// @vitest-environment node
/*
 * catalog_facets con tag_limit (requerimientos v2.16, RF-47) contra las migraciones del repositorio,
 * sin conexión (PGlite). Una sección con 35 etiquetas de frecuencias distintas: por omisión devuelve
 * las 30 más usadas (como antes, para el sitio que no pasa tag_limit); con null, todas; las etiquetas
 * de productos ocultos no cuentan; el visitante puede llamarla; y la reversa vuelve a la firma
 * anterior.
 */
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDatabase, MIGRATIONS, migrationFiles, readSql, ROLLBACK } from './support/pglite.ts';

const MIGRATION = '20261221013330_catalog_facets_tag_limit.sql';
const SECTION = '10000000-0000-4000-8000-000000000001';
const CHILD = '10000000-0000-4000-8000-000000000002';
const OTHER = '10000000-0000-4000-8000-000000000003';
const TAGS = 35;
/** Etiqueta n (1 a 35): la usan n productos visibles, así que la más usada es la 35. */
const tagName = (n: number) => `etiqueta-${String(n).padStart(2, '0')}`;
const byFrequency = (count: number) => Array.from({ length: count }, (_, i) => tagName(TAGS - i));

let db: PGlite;

type FacetsRow = { tags: string[] };

async function facets(args: string, role = 'anon'): Promise<string[]> {
  await db.exec('begin');
  try {
    await db.exec(`set local role ${role}`);
    const { rows } = await db.query<FacetsRow>(`select tags from public.catalog_facets(${args})`);
    return rows[0]?.tags ?? [];
  } finally {
    await db.exec('rollback');
  }
}

beforeAll(async () => {
  db = await createDatabase();
  await db.exec(`
    insert into public.categories (id, name, slug) values ('${SECTION}', 'Sección de prueba', 'seccion-prueba'),
      ('${OTHER}', 'Otra de prueba', 'otra-prueba');
    insert into public.categories (id, name, slug, parent_id)
      values ('${CHILD}', 'Hija de prueba', 'hija-prueba', '${SECTION}');
    insert into public.tags (name) select 'etiqueta-' || lpad(n::text, 2, '0') from generate_series(1, ${TAGS}) n;
    insert into public.tags (name) values ('solo-oculto'), ('otra-seccion');

    -- 35 productos visibles en la subcategoría: el producto k lleva las etiquetas k a 35, así que la
    -- etiqueta n la usan n productos.
    insert into public.products (id, sku, name, base_price, is_active)
      select ('30000000-0000-4000-8000-' || lpad(k::text, 12, '0'))::uuid, 'SKU-' || k, 'Producto ' || k, 100, true
      from generate_series(1, ${TAGS}) k;
    insert into public.product_categories (product_id, category_id)
      select ('30000000-0000-4000-8000-' || lpad(k::text, 12, '0'))::uuid, '${CHILD}' from generate_series(1, ${TAGS}) k;
    insert into public.product_tags (product_id, tag_id)
      select ('30000000-0000-4000-8000-' || lpad(k::text, 12, '0'))::uuid, t.id
      from generate_series(1, ${TAGS}) k
      join public.tags t on t.name::text between 'etiqueta-' || lpad(k::text, 2, '0') and 'etiqueta-${TAGS}';

    -- Un producto oculto en la sección y uno visible en otra sección.
    insert into public.products (id, sku, name, base_price, is_active) values
      ('40000000-0000-4000-8000-000000000001', 'OCULTO', 'Oculto', 100, false),
      ('40000000-0000-4000-8000-000000000002', 'OTRA', 'Otra sección', 100, true);
    insert into public.product_categories (product_id, category_id) values
      ('40000000-0000-4000-8000-000000000001', '${CHILD}'),
      ('40000000-0000-4000-8000-000000000002', '${OTHER}');
    insert into public.product_tags (product_id, tag_id)
      select '40000000-0000-4000-8000-000000000001', id from public.tags where name = 'solo-oculto';
    insert into public.product_tags (product_id, tag_id)
      select '40000000-0000-4000-8000-000000000002', id from public.tags where name = 'otra-seccion';
  `);
}, 60_000);

afterAll(async () => {
  await db.close();
});

describe('catalog_facets con tag_limit', () => {
  it('por omisión devuelve las 30 más usadas, como antes (sitio que no pasa tag_limit)', async () => {
    expect(await facets(`'seccion-prueba'`)).toEqual(byFrequency(30));
    expect(await facets(`category_slug => 'seccion-prueba'`)).toEqual(byFrequency(30));
  });

  it('con tag_limit null devuelve todas las etiquetas de la sección, de la más usada a la menos', async () => {
    expect(await facets(`'seccion-prueba', null`)).toEqual(byFrequency(TAGS));
  });

  it('respeta un límite menor; un límite negativo cuenta como 0', async () => {
    expect(await facets(`'seccion-prueba', 5`)).toEqual(byFrequency(5));
    expect(await facets(`'seccion-prueba', 0`)).toEqual([]);
    expect(await facets(`'seccion-prueba', -3`)).toEqual([]);
  });

  it('no cuenta etiquetas de productos ocultos ni de otras secciones', async () => {
    const all = await facets(`'seccion-prueba', null`);
    expect(all).not.toContain('solo-oculto');
    expect(all).not.toContain('otra-seccion');
    expect(await facets(`'otra-prueba', null`)).toEqual(['otra-seccion']);
  });

  it('sin categoría cuenta todo el catálogo visible', async () => {
    const all = await facets(`null, null`);
    expect(all).toHaveLength(TAGS + 1);
    expect(all).toContain('otra-seccion');
    expect(all).not.toContain('solo-oculto');
  });

  it('el visitante y el usuario con sesión pueden llamarla', async () => {
    expect(await facets(`'seccion-prueba', null`, 'authenticated')).toHaveLength(TAGS);
  });

  it('la reversa vuelve a catalog_facets(category_slug) con 30 etiquetas, y la migración se puede reaplicar', async () => {
    await db.exec(readSql(ROLLBACK, MIGRATION));
    expect(await facets(`'seccion-prueba'`)).toEqual(byFrequency(30));
    await expect(facets(`'seccion-prueba', null`)).rejects.toThrow();

    expect(migrationFiles()).toContain(MIGRATION);
    await db.exec(readSql(MIGRATIONS, MIGRATION));
    expect(await facets(`'seccion-prueba', null`)).toHaveLength(TAGS);
  });
});
