/**
 * Columnas públicas de la ficha. Las usan la consulta normal (cliente de Supabase) y la consulta
 * adelantada desde index.html: una sola lista para las dos. Nunca stock ni stock_status: no se
 * muestran al cliente de ninguna forma (y el visitante no tiene permiso sobre ellas).
 */
export const PRODUCT_DETAIL_COLUMNS =
  'id, sku, name, price, tax_rate, description, image_path, size, colors, product_categories(categories(slug)), product_tags(tags(name))';

/**
 * Parámetros PostgREST equivalentes a la consulta del cliente de Supabase: la ficha de un
 * producto publicado por id (`is_active` además de la RLS, igual que `getProduct`).
 */
export function productDetailQuery(id: string): string {
  const select = PRODUCT_DETAIL_COLUMNS.replace(/\s+/g, '');
  return `select=${select}&id=eq.${id}&is_active=eq.true`;
}
