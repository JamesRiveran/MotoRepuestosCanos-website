// @vitest-environment node
/*
 * Permisos del panel por rol (requerimientos v2.14) contra las migraciones del repositorio, sin
 * conexión: PGlite (Postgres en WebAssembly) aplica supabase/migrations/ en orden sobre un preludio
 * que imita lo que Supabase trae (roles anon/authenticated/service_role, auth.users, auth.jwt(),
 * storage). Cada consulta corre con el rol y el JWT de quien la hace, en una transacción que se
 * deshace salvo que la prueba la confirme. Las pruebas de un archivo corren en orden y comparten la
 * base: cada bloque parte de lo que dejó el anterior.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const MIGRATIONS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');

const PRELUDE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create role supabase_auth_admin nologin;
create schema extensions; create schema auth; create schema private; create schema storage;
grant usage on schema public, extensions, auth to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text, encrypted_password text, raw_app_meta_data jsonb default '{}',
  email_confirmed_at timestamptz, last_sign_in_at timestamptz);
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
create function public.rls_auto_enable() returns event_trigger language plpgsql as $$ begin end $$;
create function storage.extension(name text) returns text language sql as $$ select split_part(name,'.',2) $$;
`;

const ADMIN = '00000000-0000-4000-8000-00000000000a';
const E = (n: number) => `00000000-0000-4000-8000-0000000000e${n}`;
const CAT = '10000000-0000-4000-8000-000000000001';
const PUB = '20000000-0000-4000-8000-000000000001';
const HID = '20000000-0000-4000-8000-000000000002';
const NEW = '20000000-0000-4000-8000-000000000003';
const NOBODY = '00000000-0000-0000-0000-0000000000f1';

type Row = Record<string, unknown>;
let db: PGlite;
let passed = 0;
const ok = () => {
  passed++;
};

const claims = (sub: string, role = 'employee') =>
  JSON.stringify({ sub, role: 'authenticated', app_metadata: { role } });

/** Ejecuta como un rol con su JWT, dentro de una transacción que se deshace (salvo commit). */
async function as(who: string, sql: string, { commit = false } = {}): Promise<Row[]> {
  const [pgRole, jwt] =
    who === 'anon'
      ? ['anon', JSON.stringify({ role: 'anon' })]
      : who === 'service'
        ? ['service_role', JSON.stringify({ role: 'service_role' })]
        : who === 'admin'
          ? ['authenticated', claims(ADMIN, 'admin')]
          : ['authenticated', claims(who)];
  await db.exec('begin');
  try {
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [jwt]);
    await db.exec(`set local role ${pgRole}`);
    const result = await db.query<Row>(sql);
    await db.exec(commit ? 'commit' : 'rollback');
    return result.rows;
  } catch (e) {
    await db.exec('rollback');
    throw e;
  }
}

const first = async (rows: Promise<Row[]>): Promise<Row> => {
  const row = (await rows)[0];
  assert.ok(row, 'la consulta no devolvió filas');
  return row;
};

const denied = async (promise: Promise<unknown>, re = /permis|42501|No tienes|Solo/) => {
  await assert.rejects(
    promise,
    (e: Error & { code?: string }) => re.test(e.message) || e.code === '42501',
  );
};

const setModules = (user: string, mods: string[]) =>
  as(
    'admin',
    `select public.admin_set_staff_modules('${user}', array[${mods.map((m) => `'${m}'`).join(',')}]::public.panel_module[]) as m`,
    { commit: true },
  );

type SaveInput = {
  id?: string;
  sku?: string;
  name?: string;
  price?: number;
  stock?: number;
  active?: boolean;
  image?: string;
  cats?: string[];
  tags?: string[];
};
const save = (who: string, input: SaveInput = {}) => {
  const {
    id = HID,
    sku = 'A1',
    name = 'Disco',
    price = 2000,
    stock = -2,
    active = false,
    image = '',
    cats = [CAT],
    tags = [],
  } = input;
  return as(
    who,
    `select public.admin_save_product('${id}', '${sku}', '${name}', '', ${price}, ${stock}, ${active}, '', '{}',
      '${image}', array[${cats.map((c) => `'${c}'`).join(',')}]::uuid[], array[${tags.map((t) => `'${t}'`).join(',')}]::text[]) as id`,
    { commit: true },
  );
};

const product = (id: string) =>
  first(db.query<Row>(`select * from public.products where id = '${id}'`).then((r) => r.rows));
const count = async (sql: string) =>
  Number((await first(db.query<Row>(sql).then((r) => r.rows))).n);
const roleOf = async (id: string) =>
  (
    await first(
      db
        .query<Row>(`select raw_app_meta_data ->> 'role' r from auth.users where id = '${id}'`)
        .then((r) => r.rows),
    )
  ).r;

beforeAll(async () => {
  db = new PGlite({ extensions: { citext, unaccent, pg_trgm } });
  await db.exec(PRELUDE);
  for (const file of fs
    .readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    try {
      await db.exec(fs.readFileSync(path.join(MIGRATIONS, file), 'utf8'));
    } catch (e) {
      throw new Error(`${file}: ${(e as Error).message}`);
    }
  }
  await db.exec(`
    insert into auth.users (id, email, raw_app_meta_data) values
      ('${ADMIN}', 'admin@x.test', '{"role":"admin"}'),
      ('${E(1)}', 'e1@x.test', '{"role":"employee"}'), ('${E(2)}', 'e2@x.test', '{"role":"employee"}'),
      ('${E(3)}', 'e3@x.test', '{"role":"employee"}'), ('${E(4)}', 'e4@x.test', '{"role":"employee"}');
    insert into public.staff_members (user_id, display_name, active, must_change_password) values
      ('${E(1)}', 'Uno', true, false), ('${E(2)}', 'Dos', false, false), ('${E(3)}', 'Tres', true, true),
      ('${E(4)}', 'Cuatro', true, false);
    insert into public.categories (id, name, slug) values ('${CAT}', 'Frenos', 'frenos');
    insert into public.products (id, sku, name, price, stock, is_active) values
      ('${PUB}', 'A1', 'Pastillas', 1000, 3, true), ('${HID}', 'A1', 'Disco', 2000, -2, false);
    insert into public.product_categories values ('${PUB}', '${CAT}'), ('${HID}', '${CAT}');
  `);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe('permisos del panel en la base (migraciones con PGlite)', () => {
  it('visitante', async () => {
    assert.deepEqual(
      (await as('anon', 'select id from public.products')).map((r) => r.id),
      [PUB],
    );
    ok();
    await denied(as('anon', 'select stock from public.products'));
    ok();
    assert.equal(
      (await first(as('anon', `select public.has_permission('productos.ver') v`))).v,
      false,
    );
    ok();
    await denied(as('anon', 'select * from public.admin_products()'));
    ok();
    await denied(as('anon', 'select * from public.staff_members'));
    ok();
  });

  it('migración 1: sin TRUNCATE', async () => {
    await denied(as(E(1), 'truncate public.tags'));
    ok();
    await denied(as('anon', 'truncate public.products'));
    ok();
  });

  it('empleado sin módulos', async () => {
    assert.deepEqual(
      (await as(E(1), 'select id from public.products')).map((r) => r.id),
      [PUB],
    );
    ok();
    await denied(as(E(1), 'select * from public.admin_products()'));
    ok();
    assert.equal((await as(E(1), 'select * from public.admin_duplicate_skus')).length, 0);
    ok();
    assert.equal(
      (
        await as(
          E(1),
          `update public.products set is_active = false where id = '${PUB}' returning id`,
        )
      ).length,
      0,
    );
    ok();
    assert.equal(
      (await as(E(1), `delete from public.products where id = '${PUB}' returning id`)).length,
      0,
    );
    ok();
    await denied(save(E(1)));
    ok();
    assert.equal((await as(E(1), 'select * from public.staff_members')).length, 1);
    ok();
    await denied(
      as(
        E(1),
        `insert into public.staff_permissions (user_id, module) values ('${E(1)}', 'productos.ver')`,
      ),
    );
    ok();
    await denied(
      as(
        E(1),
        `select public.admin_set_staff_modules('${E(1)}', array['productos.ver']::public.panel_module[])`,
      ),
    );
    ok();
    await denied(as(E(1), 'select * from public.admin_list_staff()'));
    ok();
  });

  it('D4: cualquier módulo agrega «Ver productos»', async () => {
    assert.deepEqual(
      (await first(setModules(E(1), ['productos.publicar']))).m,
      '{productos.ver,productos.publicar}',
    );
    ok();
  });

  it('empleado con ver + publicar', async () => {
    const rows = await as(
      E(1),
      'select id, stock, stock_status from public.admin_products() order by sku, name',
    );
    assert.equal(rows.length, 2);
    ok();
    assert.ok(rows.every((r) => r.stock === null && r.stock_status === null));
    ok();
    assert.equal(
      (await as(E(1), 'select id from public.admin_products() where stock < 0')).length,
      0,
    );
    ok();
    await denied(as(E(1), 'select stock from public.products'));
    ok();
    assert.equal((await as(E(1), 'select * from public.admin_duplicate_skus')).length, 1);
    ok();
    assert.equal(
      (
        await as(
          E(1),
          `update public.products set is_active = true where id = '${HID}' returning id`,
        )
      ).length,
      1,
    );
    ok();
    await denied(as(E(1), `update public.products set name = 'X' where id = '${HID}'`));
    ok();
    await denied(as(E(1), `update public.products set image_path = 'x.webp' where id = '${HID}'`));
    ok();
    await denied(as(E(1), `update public.products set stock = 9 where id = '${HID}'`));
    ok();
    await denied(as(E(1), `insert into public.products (sku, name, price) values ('N', 'N', 1)`));
    ok();
    await save(E(1), { active: true, name: 'Ignorado', stock: 99, image: 'otra.webp', cats: [] });
    const p = await product(HID);
    assert.equal(p.is_active, true);
    assert.equal(p.name, 'Disco');
    assert.equal(Number(p.stock), -2);
    assert.equal(p.image_path, null);
    ok();
    await db.exec(`update public.products set is_active = false where id = '${HID}'`);
  });

  it('empleado con ver + editar (D1, D3)', async () => {
    await setModules(E(1), ['productos.editar']);
    await save(E(1), {
      id: NEW,
      sku: 'N1',
      name: 'Nuevo',
      stock: 7,
      active: true,
      image: 'products/n/x.webp',
      tags: ['Freno'],
    });
    let p = await product(NEW);
    assert.equal(Number(p.stock), 0);
    ok();
    assert.equal(p.is_active, false);
    ok();
    assert.equal(p.image_path, null);
    ok();
    assert.equal(
      await count(`select count(*)::int n from public.product_tags where product_id = '${NEW}'`),
      1,
    );
    ok();
    await save(E(1), { id: NEW, sku: 'N1', name: 'Nuevo 2', stock: 50, active: true });
    p = await product(NEW);
    assert.equal(p.name, 'Nuevo 2');
    assert.equal(Number(p.stock), 0);
    assert.equal(p.is_active, false);
    ok();
    await denied(save(E(1), { id: NEW, cats: [] }), /categor/);
    ok();
    await denied(as(E(1), `update public.products set stock = 1 where id = '${NEW}'`));
    ok();
  });

  it('empleado con ver + editar + existencias', async () => {
    await setModules(E(1), ['productos.editar', 'existencias.ver']);
    assert.equal(
      Number(
        (await first(as(E(1), `select stock from public.admin_products() where id = '${HID}'`)))
          .stock,
      ),
      -2,
    );
    ok();
    await save(E(1), { id: NEW, sku: 'N1', name: 'Nuevo 2', stock: 12.5 });
    assert.equal(Number((await product(NEW)).stock), 12.5);
    ok();
  });

  it('empleado con ver + fotos (D2)', async () => {
    await setModules(E(1), ['fotos.editar']);
    await save(E(1), {
      id: NEW,
      sku: 'Z',
      name: 'Z',
      stock: 1,
      image: 'products/n/foto.webp',
      cats: [],
    });
    const p = await product(NEW);
    assert.equal(p.image_path, 'products/n/foto.webp');
    assert.equal(p.name, 'Nuevo 2');
    assert.equal(Number(p.stock), 12.5);
    ok();
    assert.equal(
      await count(
        `select count(*)::int n from public.product_categories where product_id = '${NEW}'`,
      ),
      1,
    );
    ok();
    await denied(save(E(1), { id: '20000000-0000-4000-8000-000000000009', sku: 'Q', name: 'Q' }));
    ok();
    assert.equal(
      (await as(E(1), `delete from public.products where id = '${NEW}' returning id`)).length,
      0,
    );
    ok();
  });

  it('empleado con ver + eliminar', async () => {
    await setModules(E(1), ['productos.eliminar']);
    assert.equal(
      (
        await as(E(1), `delete from public.products where id = '${NEW}' returning id`, {
          commit: true,
        })
      ).length,
      1,
    );
    ok();
    await denied(as(E(1), `insert into public.tags (name) values ('x')`));
    ok();
  });

  it('quitar permisos vale de inmediato', async () => {
    await setModules(E(1), []);
    await denied(as(E(1), 'select * from public.admin_products()'));
    ok();
  });

  it('desactivado y contraseña temporal pendiente', async () => {
    await setModules(E(2), ['productos.ver', 'productos.eliminar']);
    await setModules(E(3), ['productos.ver']);
    assert.equal(
      (await first(as(E(2), `select public.has_permission('productos.ver') v`))).v,
      false,
    );
    ok();
    assert.equal(
      (await as(E(2), `delete from public.products where id = '${PUB}' returning id`)).length,
      0,
    );
    ok();
    assert.equal(
      (await first(as(E(3), `select public.has_permission('productos.ver') v`))).v,
      false,
    );
    ok();
    await db.exec(`update auth.users set encrypted_password = 'nuevo' where id = '${E(3)}'`);
    assert.equal(
      await count(
        `select (not must_change_password)::int n from public.staff_members where user_id = '${E(3)}'`,
      ),
      1,
    );
    ok();
    assert.equal(
      (await first(as(E(3), `select public.has_permission('productos.ver') v`))).v,
      true,
    );
    ok();
  });

  it('administrador (sin cambios)', async () => {
    assert.equal((await as('admin', 'select stock from public.admin_products()')).length, 2);
    ok();
    await save('admin', {
      stock: 4,
      active: true,
      image: 'products/h/a.webp',
      name: 'Disco admin',
    });
    const p = await product(HID);
    assert.deepEqual(
      [Number(p.stock), p.is_active, p.image_path, p.name],
      [4, true, 'products/h/a.webp', 'Disco admin'],
    );
    ok();
    const list = await as(
      'admin',
      'select email, modules from public.admin_list_staff() order by email',
    );
    assert.equal(list.length, 4);
    assert.equal(list[2]?.modules, '{productos.ver}');
    ok();
  });

  it('correos de administrador (Edge Function)', async () => {
    await denied(as(E(4), "select public.is_admin_email('x@y.z')"));
    ok();
    await db.exec("insert into private.admin_emails (email) values ('jefe@x.test')");
    assert.equal(
      (await first(as('service', "select public.is_admin_email(' JEFE@x.test ') v"))).v,
      true,
    );
    ok();
    assert.equal(
      (await first(as('service', "select public.is_admin_email('otro@x.test') v"))).v,
      false,
    );
    ok();
  });

  it('carga del inventario (service_role)', async () => {
    assert.equal(
      (
        await as(
          'service',
          `update public.products set stock = 77 where id = '${PUB}' returning id`,
        )
      ).length,
      1,
    );
    ok();
  });

  it('rol de empleado persistente (Auth reescribe app_metadata)', async () => {
    await db.exec(
      `update auth.users set raw_app_meta_data = '{"provider":"email","providers":["email"]}' where id = '${E(4)}'`,
    );
    assert.equal(await roleOf(E(4)), 'employee');
    ok();
    await db.exec(
      `insert into auth.users (id, email, raw_app_meta_data) values ('${NOBODY}', 'nadie@x.test', '{}')`,
    );
    await db.exec(
      `update auth.users set raw_app_meta_data = '{"provider":"email"}' where id = '${NOBODY}'`,
    );
    assert.equal(await roleOf(NOBODY), null);
    ok();
    await db.exec(
      `update auth.users set raw_app_meta_data = '{"role":"admin"}' where id = '${E(1)}'`,
    );
    assert.equal(await roleOf(E(1)), 'admin');
    ok();
  });

  it('corrieron las 60 comprobaciones', () => {
    expect(passed).toBe(60);
  });
});
