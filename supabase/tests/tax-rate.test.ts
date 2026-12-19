// @vitest-environment node
/*
 * IVA por producto (requerimientos v2.15) contra las migraciones del repositorio, sin conexión
 * (PGlite). Parte de la base como está hoy en producción (hasta la migración 21), carga precios
 * finales enteros como los del inventario, aplica la migración 1 y comprueba que **ningún precio
 * final cambia**; luego la migración 2 y las dos reversas. Aparte comprueba que la migración 1 se
 * detiene sin cambiar nada si un precio no sobreviviría la conversión.
 */
import assert from 'node:assert/strict';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FINAL_PRICE_CASES } from '../../src/admin-products/model/final-price-cases.ts';
import { MIGRATIONS, ROLLBACK, createDatabase, migrationFiles, readSql } from './support/pglite.ts';

const M1 = '20261219044757_iva_por_producto.sql';
const M2 = '20261219044758_iva_por_producto_limpieza.sql';
const BEFORE = migrationFiles().filter((f) => f < M1);

const ADMIN = '00000000-0000-4000-8000-00000000000a';
const CAT = '10000000-0000-4000-8000-000000000001';
const OLD_DATE = '2026-12-05T12:00:00Z';
/** Precios finales de prueba: todos los enteros hasta ₡60.000 y saltos hasta ₡2.000.000. */
const SERIES = `(select g from generate_series(1, 60000) g
                 union all select g from generate_series(60001, 2000000, 997) g)`;

type Row = Record<string, unknown>;

async function as(db: PGlite, who: 'anon' | 'admin', sql: string): Promise<Row[]> {
  const [role, jwt] =
    who === 'anon'
      ? ['anon', { role: 'anon' }]
      : ['authenticated', { sub: ADMIN, role: 'authenticated', app_metadata: { role: 'admin' } }];
  await db.exec('begin');
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(jwt)]);
    await db.exec(`set local role ${role}`);
    const result = await db.query<Row>(sql);
    await db.exec('commit');
    return result.rows;
  } catch (e) {
    await db.exec('rollback');
    throw e;
  }
}

const one = async (db: PGlite, sql: string): Promise<Row> => {
  const row = (await db.query<Row>(sql)).rows[0];
  assert.ok(row, 'la consulta no devolvió filas');
  return row;
};
const num = async (db: PGlite, sql: string) => Number((await one(db, sql)).n);
const hasColumn = async (db: PGlite, column: string) =>
  (await num(
    db,
    `select count(*)::int n from information_schema.columns
      where table_schema = 'public' and table_name = 'products' and column_name = '${column}'`,
  )) === 1;

const saveNew = (db: PGlite, id: string, base: number, rate: number, price?: number) =>
  as(
    db,
    'admin',
    price === undefined
      ? `select public.admin_save_product('${id}', 'S-${id.slice(-4)}', 'Nuevo', '', ${base}, ${rate},
           0, true, '', '{}', '', array['${CAT}']::uuid[], '{}'::text[]) as id`
      : `select public.admin_save_product('${id}', 'S-${id.slice(-4)}', 'Viejo', '', ${price}, 0,
           true, '', '{}', '', array['${CAT}']::uuid[], '{}'::text[]) as id`,
  );

const seed = (db: PGlite) =>
  db.exec(`
    insert into auth.users (id, email, raw_app_meta_data) values ('${ADMIN}', 'admin@x.test', '{"role":"admin"}');
    insert into public.categories (id, name, slug) values ('${CAT}', 'Frenos', 'frenos');
    insert into public.products (sku, name, price, stock, is_active, created_at, updated_at)
      select 'S' || g, 'Producto ' || g, g, 1, g % 2 = 0, '${OLD_DATE}', '${OLD_DATE}' from ${SERIES} s(g);
  `);

describe('IVA por producto: migraciones con PGlite', () => {
  let db: PGlite;
  let total = 0;

  beforeAll(async () => {
    db = await createDatabase(BEFORE);
    await seed(db);
    total = await num(db, 'select count(*)::int n from public.products');
  }, 120_000);

  afterAll(async () => {
    await db?.close();
  });

  it('migración 1: ningún precio final cambia', async () => {
    await db.exec(readSql(MIGRATIONS, M1));
    expect(total).toBeGreaterThan(60_000);
    expect(
      await num(
        db,
        `select count(*)::int n from public.products
          where price <> substring(sku from 2)::numeric or tax_rate <> 13
             or base_price <> round(price / 1.13, 4)`,
      ),
    ).toBe(0);
  }, 120_000);

  it('migración 1: guarda el respaldo y no marca los productos como modificados', async () => {
    expect(await num(db, 'select count(*)::int n from private.precios_respaldo_v2_15')).toBe(total);
    expect(
      await num(
        db,
        `select count(*)::int n from public.products where updated_at <> '${OLD_DATE}'`,
      ),
    ).toBe(0);
  });

  it('la base calcula los mismos precios finales que la vista previa del panel', async () => {
    for (const c of FINAL_PRICE_CASES) {
      const row = await one(
        db,
        `select round(${c.base}::numeric(14,4) * (1 + ${c.rate}::numeric(5,2) / 100)) as n`,
      );
      expect([c.note, Number(row.n)]).toEqual([c.note, c.final]);
    }
    for (const [i, c] of FINAL_PRICE_CASES.filter((x) => x.final > 0).entries()) {
      const id = `30000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
      await saveNew(db, id, c.base, c.rate);
      expect(await num(db, `select price n from public.products where id = '${id}'`)).toBe(c.final);
    }
  });

  it('restricciones: tarifa de 0 a 100, precio sin IVA y precio final mayores que 0', async () => {
    const insert = (base: number, rate: number) =>
      db.exec(
        `insert into public.products (sku, name, base_price, tax_rate) values ('R', 'R', ${base}, ${rate})`,
      );
    await expect(insert(100, -1)).rejects.toThrow(/products_tax_rate_check/);
    await expect(insert(100, 100.01)).rejects.toThrow(/products_tax_rate_check/);
    await expect(insert(0, 13)).rejects.toThrow(/products_base_price_check/);
    await expect(insert(0.4, 0)).rejects.toThrow(/products_price_check/);
    await expect(db.exec(`update public.products set price = 1 where sku = 'S1'`)).rejects.toThrow(
      /can only be updated to DEFAULT|generated|generada/i,
    );
  });

  it('el visitante lee el precio final y la tarifa, nunca el precio sin IVA ni el stock', async () => {
    const rows = await as(db, 'anon', 'select price, tax_rate from public.products limit 1');
    expect(Number(rows[0]?.tax_rate)).toBe(13);
    await expect(as(db, 'anon', 'select base_price from public.products')).rejects.toThrow(
      /permission|permiso/i,
    );
    await expect(as(db, 'anon', 'select stock from public.products')).rejects.toThrow(
      /permission|permiso/i,
    );
    const found = await as(
      db,
      'anon',
      `select price, tax_rate from public.search_products('Producto 2500') where sku = 'S2500'`,
    );
    expect(found.map((r) => [Number(r.price), Number(r.tax_rate)])).toEqual([[2500, 13]]);
  });

  it('el panel lee precio sin IVA, tarifa y precio final', async () => {
    const [row] = await as(
      db,
      'admin',
      `select base_price, tax_rate, price, stock from public.admin_products() where sku = 'S2500'`,
    );
    expect([
      row?.base_price,
      Number(row?.tax_rate),
      Number(row?.price),
      Number(row?.stock),
    ]).toEqual(['2212.3894', 13, 2500, 1]);
  });

  it('puente de la migración 1: la firma anterior convierte el precio final', async () => {
    const id = '40000000-0000-4000-8000-000000000001';
    await saveNew(db, id, 0, 0, 2500);
    const row = await one(
      db,
      `select base_price, tax_rate, price from public.products where id = '${id}'`,
    );
    expect([row.base_price, Number(row.tax_rate), Number(row.price)]).toEqual([
      '2212.3894',
      13,
      2500,
    ]);
  });

  it('migración 2: quita el puente y conserva el respaldo', async () => {
    await db.exec(readSql(MIGRATIONS, M2));
    await expect(saveNew(db, '40000000-0000-4000-8000-000000000002', 0, 0, 2500)).rejects.toThrow(
      /does not exist|no existe/,
    );
    expect(await num(db, 'select count(*)::int n from private.precios_respaldo_v2_15')).toBe(total);
  });

  it('cambiar la tarifa cambia el precio final', async () => {
    await as(
      db,
      'admin',
      `select public.admin_save_product(id, sku, name, '', base_price, 0, 1, true, '', '{}', '',
         array['${CAT}']::uuid[], '{}'::text[])
         from public.products where sku = 'S2500'`,
    );
    expect(await num(db, `select price n from public.products where sku = 'S2500'`)).toBe(2212);
  });

  it('reversas: price vuelve a ser normal con el precio final del momento', async () => {
    const before = await db.query<Row>('select id, price from public.products order by id');
    await db.exec(readSql(ROLLBACK, M2));
    await db.exec(readSql(ROLLBACK, M1));
    expect(await hasColumn(db, 'base_price')).toBe(false);
    expect(await hasColumn(db, 'tax_rate')).toBe(false);
    const after = await db.query<Row>('select id, price from public.products order by id');
    expect(after.rows).toEqual(before.rows);
    expect(await num(db, `select price n from public.products where sku = 'S2500'`)).toBe(2212);
    expect(
      await num(
        db,
        `select count(*)::int n from public.products
          where updated_at <> '${OLD_DATE}' and sku like 'S%' and name like 'Producto%'
            and sku <> 'S2500'`,
      ),
    ).toBe(0);
    // Todo vuelve a funcionar como antes: búsqueda, listado del panel y guardar con precio final.
    const found = await as(
      db,
      'anon',
      `select * from public.search_products('Producto 2600') where sku = 'S2600'`,
    );
    expect(Object.keys(found[0] ?? {})).not.toContain('tax_rate');
    const [row] = await as(
      db,
      'admin',
      `select price, stock from public.admin_products() where sku = 'S2600'`,
    );
    expect([Number(row?.price), Number(row?.stock)]).toEqual([2600, 1]);
    const id = '40000000-0000-4000-8000-000000000003';
    await saveNew(db, id, 0, 0, 3333);
    expect(await num(db, `select price n from public.products where id = '${id}'`)).toBe(3333);
    expect(await num(db, 'select count(*)::int n from private.precios_respaldo_v2_15')).toBe(total);
  }, 120_000);
});

describe('IVA por producto: la migración 1 se detiene si un precio cambiaría', () => {
  let db: PGlite;

  beforeAll(async () => {
    db = await createDatabase(BEFORE);
    // Un precio con céntimos no sobrevive al redondeo a colones enteros.
    await db.exec(`
      insert into public.products (sku, name, price) values ('A', 'A', 2500), ('B', 'B', 1000.50);
    `);
  }, 120_000);

  afterAll(async () => {
    await db?.close();
  });

  it('no aplica nada', async () => {
    await db.exec('begin');
    await expect(db.exec(readSql(MIGRATIONS, M1))).rejects.toThrow(
      /cambiaría el precio final de 1 productos/,
    );
    await db.exec('rollback');
    expect(await hasColumn(db, 'base_price')).toBe(false);
    expect(
      await num(
        db,
        `select count(*)::int n from information_schema.tables
          where table_schema = 'private' and table_name = 'precios_respaldo_v2_15'`,
      ),
    ).toBe(0);
    expect(await num(db, `select price n from public.products where sku = 'B'`)).toBe(1000.5);
  });
});
