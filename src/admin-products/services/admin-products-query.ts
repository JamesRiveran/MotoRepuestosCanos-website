import type { AppSupabaseClient } from '@/shared/supabase';
import type { AdminListParams } from '../model';

/** Columnas del producto en el panel, con categorías y etiquetas. */
export const ADMIN_PRODUCT_COLUMNS =
  'id, sku, name, description, base_price, tax_rate, price, stock, is_active, image_path, size, colors, updated_at, ' +
  'product_categories(categories(id, slug, name)), product_tags(tags(name))';

/** Evita que el texto buscado rompa la sintaxis de los filtros de PostgREST. */
const sanitize = (q: string) => q.replace(/[%_*,()"\\]/g, ' ').trim();

/**
 * Consulta `admin_products()` con los filtros del listado. `categoryIds` son la categoría elegida
 * y sus subcategorías; van como parámetro de la función porque PostgREST no filtra por relaciones
 * embebidas sobre el resultado de una función. El producto sigue mostrando todas sus categorías.
 * Recibe el cliente (de `getSupabase()`) porque devuelve la consulta sin ejecutar, para encadenarla.
 */
export function adminProductsQuery(
  supabase: AppSupabaseClient,
  columns: string,
  params: Pick<AdminListParams, 'q' | 'visibility' | 'stock'>,
  categoryIds: readonly string[] | null,
  options: { count?: 'exact'; head?: boolean } = {},
) {
  const args = categoryIds ? { category_ids: [...categoryIds] } : {};
  let query = supabase.rpc('admin_products', args, options).select(columns);

  const q = sanitize(params.q);
  if (q) query = query.or(`name.ilike.*${q}*,sku.ilike.*${q}*`);
  if (params.visibility === 'publicados') query = query.eq('is_active', true);
  if (params.visibility === 'ocultos') query = query.eq('is_active', false);
  if (params.stock === 'con-stock') query = query.gt('stock', 0);
  if (params.stock === 'sin-stock') query = query.eq('stock', 0);
  if (params.stock === 'negativo') query = query.lt('stock', 0);
  return query;
}
