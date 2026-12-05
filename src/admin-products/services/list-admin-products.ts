import { getSupabase } from '@/shared/supabase';
import { ADMIN_PAGE_SIZE, type AdminListParams, type AdminProduct, type AdminSort } from '../model';
import { ADMIN_PRODUCT_COLUMNS, adminProductsQuery } from './admin-products-query';
import { toRequestError } from './request-error';
import { toAdminProduct, type AdminProductRow } from './to-admin-product';

const ORDER: Record<AdminSort, { column: string; ascending: boolean }> = {
  recientes: { column: 'updated_at', ascending: false },
  nombre: { column: 'name', ascending: true },
  'precio-asc': { column: 'price', ascending: true },
  'precio-desc': { column: 'price', ascending: false },
  'stock-asc': { column: 'stock', ascending: true },
};

const RANGE_NOT_SATISFIABLE = 'PGRST103';

export type AdminProductPage = { items: AdminProduct[]; total: number };

/** Página del listado del panel (con stock: solo administradores). */
export async function listAdminProducts(
  params: AdminListParams,
  categoryIds: readonly string[] | null,
): Promise<AdminProductPage> {
  const supabase = await getSupabase();
  const from = (params.page - 1) * ADMIN_PAGE_SIZE;
  const { column, ascending } = ORDER[params.sort];
  const { data, count, error } = await adminProductsQuery(
    supabase,
    ADMIN_PRODUCT_COLUMNS,
    params,
    categoryIds,
    {
      count: 'exact',
    },
  )
    .order(column, { ascending })
    .order('id', { ascending: true })
    .range(from, from + ADMIN_PAGE_SIZE - 1);

  if (error) {
    if (error.code === RANGE_NOT_SATISFIABLE) return { items: [], total: count ?? 0 };
    throw toRequestError('cargar los productos', error);
  }
  const rows = (data ?? []) as unknown as AdminProductRow[];
  return { items: rows.map(toAdminProduct), total: count ?? rows.length };
}
