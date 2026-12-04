import { supabase } from '@/shared/supabase';
import {
  pageRange,
  parseStockStatus,
  sortToOrder,
  type CatalogPage,
  type SortOption,
} from '../model';
import { getProductImageUrl } from './get-product-image-url';

export type SearchProductsParams = {
  q?: string;
  cat?: string;
  sizes?: string[];
  colors?: string[];
  tags?: string[];
  sort: SortOption;
  page: number;
  pageSize?: number;
};

/** Columnas públicas. Nunca se pide `stock`: el público no tiene permiso sobre esa columna. */
const COLUMNS = 'id, sku, name, price, image_path, stock_status, size, colors, created_at';

/** Código de PostgREST cuando la página pedida está fuera del total. */
const RANGE_NOT_SATISFIABLE = 'PGRST103';

const nonEmpty = (values?: string[]) => (values && values.length > 0 ? values : undefined);

/**
 * Búsqueda del catálogo con orden, paginación y conteo (RPC `search_products`).
 * Solo devuelve productos publicados por el administrador, con cualquier stock (RN-14).
 */
export async function searchProducts(params: SearchProductsParams): Promise<CatalogPage> {
  const { from, to } = pageRange(params.page, params.pageSize);
  const { column, ascending } = sortToOrder(params.sort);

  const { data, count, error } = await supabase
    .rpc(
      'search_products',
      {
        q: params.q || undefined,
        category_slug: params.cat || undefined,
        filter_sizes: nonEmpty(params.sizes),
        filter_colors: nonEmpty(params.colors),
        filter_tags: nonEmpty(params.tags),
      },
      { count: 'exact' },
    )
    .select(COLUMNS)
    .order(column, { ascending })
    // Desempate estable para que la paginación no repita ni salte productos
    .order('id', { ascending: true })
    .range(from, to);

  if (error) {
    if (error.code === RANGE_NOT_SATISFIABLE) return { items: [], total: count ?? 0 };
    throw new Error(`No se pudo consultar el catálogo: ${error.message}`);
  }

  return {
    total: count ?? data.length,
    items: data.map((row) => ({
      id: row.id,
      sku: row.sku,
      name: row.name,
      price: Number(row.price),
      imageUrl: getProductImageUrl(row.image_path),
      stockStatus: parseStockStatus(row.stock_status),
      size: row.size ?? null,
      colors: row.colors ?? [],
      createdAt: row.created_at,
    })),
  };
}
