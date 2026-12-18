/**
 * Lectura de las fotos actuales: rutas de `products.image_path` (todas, visibles u ocultas, con la
 * clave secreta de .env.local, que nunca se imprime) y los bytes desde Supabase Storage o R2.
 */
import { createHash } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Fetched, ProductRow } from './plan.ts';

export const BUCKET = 'product-images';

export type Config = { supabaseUrl: string; client: SupabaseClient };

export function loadConfig(envFile = '.env.local'): Config {
  try {
    process.loadEnvFile(envFile);
  } catch {
    throw new Error(`No se pudo leer ${envFile}.`);
  }
  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl) throw new Error(`Falta VITE_SUPABASE_URL en ${envFile}.`);
  if (!key) throw new Error(`Falta SUPABASE_SERVICE_ROLE_KEY en ${envFile}.`);
  const client = createClient(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { supabaseUrl, client };
}

/** Productos con foto (solo lectura). */
export async function fetchProductRows({ client }: Config): Promise<ProductRow[]> {
  const rows: ProductRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client
      .from('products')
      .select('id, image_path')
      .not('image_path', 'is', null)
      .order('id')
      .range(from, from + 999);
    if (error) throw new Error(`Leer productos: ${error.message}`);
    rows.push(...(data as ProductRow[]));
    if (data.length < 1000) return rows;
  }
}

export const supabasePublicUrl = (supabaseUrl: string, path: string) =>
  encodeURI(`${supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`);

export const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

export async function download(url: string): Promise<{ fetched: Fetched; bytes: Buffer }> {
  const response = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } });
  const bytes = response.ok ? Buffer.from(await response.arrayBuffer()) : Buffer.alloc(0);
  return {
    bytes,
    fetched: {
      status: response.status,
      contentType: response.headers.get('content-type'),
      cacheControl: response.headers.get('cache-control'),
      sha256: response.ok ? sha256(bytes) : null,
    },
  };
}

/** Rollback: sube a Supabase Storage una foto que solo está en R2 (nunca sobrescribe). */
export async function uploadToSupabase(
  { client }: Config,
  path: string,
  bytes: Buffer,
  contentType: string,
): Promise<void> {
  const { error } = await client.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType, upsert: false, cacheControl: '31536000' });
  if (error) throw new Error(`Subir ${path} a Supabase: ${error.message}`);
}
