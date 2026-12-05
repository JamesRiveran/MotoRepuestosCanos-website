import { getSupabase } from '@/shared/supabase';
import type { AdminListParams } from '../model';
import { adminProductsQuery } from './admin-products-query';
import { toRequestError } from './request-error';

const CHUNK = 1000;

/** Ids de todos los productos que cumplen los filtros (para publicar u ocultar por lotes). */
export async function listFilteredProductIds(
  params: AdminListParams,
  categoryIds: readonly string[] | null,
): Promise<string[]> {
  const supabase = await getSupabase();
  const ids: string[] = [];
  for (let from = 0; ; from += CHUNK) {
    const { data, error } = await adminProductsQuery(supabase, 'id', params, categoryIds)
      .order('id', { ascending: true })
      .range(from, from + CHUNK - 1);
    if (error) throw toRequestError('leer los productos del filtro', error);
    const rows = (data ?? []) as unknown as { id: string }[];
    ids.push(...rows.map((r) => r.id));
    if (rows.length < CHUNK) return ids;
  }
}
