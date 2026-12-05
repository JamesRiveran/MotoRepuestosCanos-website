import { getSupabase } from '@/shared/supabase';
import { toRequestError } from './request-error';

export type DuplicateSku = { sku: string; total: number; productIds: string[] };

/** SKU repetidos (RN-01): solo se avisan, nunca se corrigen. */
export async function listDuplicateSkus(): Promise<DuplicateSku[]> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('admin_duplicate_skus')
    .select('sku, total, product_ids')
    .order('sku');
  if (error) throw toRequestError('revisar los SKU repetidos', error);
  return data.map((row) => ({
    sku: row.sku ?? '',
    total: row.total ?? 0,
    productIds: row.product_ids ?? [],
  }));
}
