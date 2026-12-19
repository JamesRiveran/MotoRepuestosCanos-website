/**
 * Acceso a Supabase con la clave secreta, solo desde esta máquina. Una función por consulta.
 * La clave se lee de .env.local (ignorado por Git) y nunca se imprime.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../src/shared/supabase/database.types.ts';
import type { BasePriceStock, ExistingProduct } from './load.ts';

export type AdminClient = SupabaseClient<Database>;

export function createAdminClient(envFile = '.env.local'): AdminClient {
  try {
    process.loadEnvFile(envFile);
  } catch {
    throw new Error(`No se pudo leer ${envFile}.`);
  }
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url) throw new Error(`Falta VITE_SUPABASE_URL en ${envFile}.`);
  if (!key) {
    throw new Error(
      `Falta SUPABASE_SERVICE_ROLE_KEY en ${envFile} (una línea propia, sin «#» al inicio).`,
    );
  }
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const fail = (what: string, error: { message: string; code?: string } | null) => {
  if (error) throw new Error(`${what}: ${error.message}${error.code ? ` (${error.code})` : ''}`);
};

/** Todos los productos (visibles u ocultos), de 1000 en 1000. */
export async function fetchExistingProducts(client: AdminClient): Promise<ExistingProduct[]> {
  const all: ExistingProduct[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client
      .from('products')
      .select('id, sku, base_price, stock')
      .order('id')
      .range(from, from + 999);
    fail('Leer productos', error);
    const rows = data ?? [];
    all.push(
      ...rows.map((r) => ({
        id: r.id,
        sku: r.sku,
        basePrice: Number(r.base_price),
        stock: Number(r.stock),
      })),
    );
    if (rows.length < 1000) return all;
  }
}

export async function fetchCategoryIds(client: AdminClient): Promise<Map<string, string>> {
  const { data, error } = await client.from('categories').select('id, slug');
  fail('Leer categorías', error);
  return new Map((data ?? []).map((c) => [c.slug, c.id]));
}

type ProductRow = Database['public']['Tables']['products']['Insert'];

/** Idempotente: si un lote se reintenta, los id ya insertados se ignoran. */
export async function insertProducts(client: AdminClient, rows: ProductRow[]): Promise<void> {
  const { error } = await client
    .from('products')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  fail('Insertar productos', error);
}

export async function insertProductCategories(
  client: AdminClient,
  rows: { product_id: string; category_id: string }[],
): Promise<void> {
  const { error } = await client
    .from('product_categories')
    .upsert(rows, { onConflict: 'product_id,category_id', ignoreDuplicates: true });
  fail('Asignar categorías', error);
}

/**
 * Solo precio sin IVA y stock: nunca la tarifa (v2.15), la visibilidad, el nombre, las categorías,
 * las etiquetas ni la foto. El precio final lo recalcula la base.
 */
export async function updatePriceAndStock(
  client: AdminClient,
  id: string,
  values: BasePriceStock,
): Promise<void> {
  const { error } = await client
    .from('products')
    .update({ base_price: values.basePrice, stock: values.stock })
    .eq('id', id);
  fail('Actualizar precio sin IVA y stock', error);
}

/**
 * Reversión: borra los productos indicados solo si siguen ocultos y sin foto (si el administrador ya
 * publicó alguno o le subió foto, se respeta). Sus categorías se borran en cascada.
 */
export async function deleteUntouchedProducts(client: AdminClient, ids: string[]): Promise<number> {
  const { error, count } = await client
    .from('products')
    .delete({ count: 'exact' })
    .in('id', ids)
    .eq('is_active', false)
    .is('image_path', null);
  fail('Borrar productos', error);
  return count ?? 0;
}

export async function countProducts(
  client: AdminClient,
  filter: { ids?: string[]; active?: boolean } = {},
): Promise<number> {
  let query = client.from('products').select('id', { count: 'exact', head: true });
  if (filter.ids) query = query.in('id', filter.ids);
  if (filter.active !== undefined) query = query.eq('is_active', filter.active);
  const { error, count } = await query;
  fail('Contar productos', error);
  return count ?? 0;
}
