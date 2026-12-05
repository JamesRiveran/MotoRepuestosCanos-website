import { getProductImageUrl, parseStockStatus } from '@/catalog';
import { supabase } from '@/shared/supabase';
import type { ProductDetail } from '../model';

/** Columnas públicas. Nunca se pide `stock`: el público no tiene permiso sobre esa columna. */
const COLUMNS =
  'id, sku, name, price, description, image_path, stock_status, size, colors, product_categories(categories(slug)), product_tags(tags(name))';

/**
 * Ficha de un producto publicado, o null si no existe o el administrador lo ocultó (RN-18).
 * Se filtra por `is_active` además de la RLS para que un administrador con sesión vea lo mismo que el público.
 */
export async function getProduct(id: string): Promise<ProductDetail | null> {
  const { data, error } = await supabase
    .from('products')
    .select(COLUMNS)
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw new Error(`No se pudo consultar el producto: ${error.message}`);
  if (!data) return null;

  return {
    id: data.id,
    sku: data.sku,
    name: data.name,
    price: Number(data.price),
    description: data.description,
    imageUrl: getProductImageUrl(data.image_path),
    stockStatus: parseStockStatus(data.stock_status),
    size: data.size ?? null,
    colors: data.colors ?? [],
    categorySlugs: data.product_categories.flatMap((link) =>
      link.categories ? [link.categories.slug] : [],
    ),
    tags: data.product_tags
      .flatMap((link) => (link.tags ? [link.tags.name] : []))
      .sort((a, b) => a.localeCompare(b, 'es')),
  };
}
