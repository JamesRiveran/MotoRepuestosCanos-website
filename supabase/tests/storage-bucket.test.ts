// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PGlite } from '@electric-sql/pglite';
import { createDatabase, MIGRATIONS, readSql, ROLLBACK } from './support/pglite.ts';

const MIGRATION = '20261221020842_bucket_product_images_privado.sql';

async function isPublic(db: PGlite) {
  const { rows } = await db.query<{ public: boolean }>(
    "select public from storage.buckets where id = 'product-images'",
  );
  return rows[0]?.public;
}

describe('bucket de respaldo product-images (20-dic)', () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createDatabase();
  }, 60_000);
  afterAll(async () => {
    await db.close();
  });

  it('queda privado después de las migraciones', async () => {
    expect(await isPublic(db)).toBe(false);
  });

  it('la reversa lo vuelve público y la migración lo cierra de nuevo', async () => {
    await db.exec(readSql(ROLLBACK, MIGRATION));
    expect(await isPublic(db)).toBe(true);
    await db.exec(readSql(MIGRATIONS, MIGRATION));
    expect(await isPublic(db)).toBe(false);
  });
});
