/*
 * Base de prueba sin conexión para las migraciones: PGlite (Postgres en WebAssembly) con un preludio
 * que imita lo que Supabase trae (roles anon/authenticated/service_role, auth.users, auth.jwt(),
 * storage). La usan permissions.test.ts y tax-rate.test.ts.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';

const SUPABASE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const MIGRATIONS = path.join(SUPABASE, 'migrations');
export const ROLLBACK = path.join(SUPABASE, 'rollback');

export const PRELUDE = `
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

/** Archivos de supabase/migrations en orden. */
export const migrationFiles = () =>
  fs
    .readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort();

export const readSql = (dir: string, file: string) =>
  fs.readFileSync(path.join(dir, file), 'utf8');

/** Base nueva con el preludio y las migraciones indicadas (por omisión, todas). */
export async function createDatabase(files: readonly string[] = migrationFiles()): Promise<PGlite> {
  const db = new PGlite({ extensions: { citext, unaccent, pg_trgm } });
  await db.exec(PRELUDE);
  for (const file of files) {
    try {
      await db.exec(readSql(MIGRATIONS, file));
    } catch (e) {
      throw new Error(`${file}: ${(e as Error).message}`);
    }
  }
  return db;
}
