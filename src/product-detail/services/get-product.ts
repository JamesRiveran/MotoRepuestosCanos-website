import { getProductImageUrl } from '@/catalog';
import { getSupabase } from '@/shared/supabase';
import { PRODUCT_DETAIL_COLUMNS, type ProductDetail } from '../model';
import { takePrefetchedProduct } from './take-prefetched-product';

/** Fila de la ficha tal como la devuelve PostgREST (con el cliente o con la consulta adelantada). */
type ProductRow = {
  id: string;
  sku: string;
  name: string;
  price: number | string;
  tax_rate: number | string;
  description: string | null;
  image_path: string | null;
  size: string | null;
  colors: string[] | null;
  product_categories: { categories: { slug: string } | null }[];
  product_tags: { tags: { name: string } | null }[];
};

/**
 * Ficha de un producto publicado, o null si no existe o el administrador lo ocultó (RN-18).
 * Si index.html ya la adelantó (ver product-prefetch.ts), usa esa respuesta; si no existe, falla o
 * no tiene la forma esperada, consulta con el cliente de Supabase como siempre.
 * Se filtra por `is_active` además de la RLS para que un administrador con sesión vea lo mismo que el público.
 */
export async function getProduct(id: string): Promise<ProductDetail | null> {
  const prefetched = takePrefetchedProduct(id);
  if (prefetched) {
    try {
      const row = await prefetched;
      if (row === null) return null;
      if (isProductRow(row, id)) return toProductDetail(row);
    } catch {
      // Respaldo: la consulta normal
    }
  }

  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_DETAIL_COLUMNS)
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(`No se pudo consultar el producto: ${error.message}`);
  if (!data) return null;
  // price es generada en la base y sus tipos la declaran nullable; nunca llega nula.
  if (!isProductRow(data, id))
    throw new Error('No se pudo consultar el producto: datos incompletos.');
  return toProductDetail(data);
}

function isProductRow(value: unknown, id: string): value is ProductRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Partial<ProductRow>;
  return (
    row.id === id &&
    typeof row.sku === 'string' &&
    typeof row.name === 'string' &&
    (typeof row.price === 'number' || typeof row.price === 'string') &&
    (typeof row.tax_rate === 'number' || typeof row.tax_rate === 'string') &&
    Array.isArray(row.product_categories) &&
    Array.isArray(row.product_tags)
  );
}

function toProductDetail(row: ProductRow): ProductDetail {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    price: Number(row.price),
    taxRate: Number(row.tax_rate),
    description: row.description,
    imageUrl: getProductImageUrl(row.image_path),
    size: row.size ?? null,
    colors: row.colors ?? [],
    categorySlugs: row.product_categories.flatMap((link) =>
      link.categories ? [link.categories.slug] : [],
    ),
    tags: row.product_tags
      .flatMap((link) => (link.tags ? [link.tags.name] : []))
      .sort((a, b) => a.localeCompare(b, 'es')),
  };
}
