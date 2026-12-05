import { getSupabase, type AppSupabaseClient } from '@/shared/supabase';
import type { AdminCounters } from '../model';
import { toRequestError } from './request-error';

const head = (supabase: AppSupabaseClient) => () =>
  supabase.rpc('admin_products', {}, { count: 'exact', head: true }).select('id');

/** Cifras de la cabecera del panel. */
export async function getAdminCounters(): Promise<AdminCounters> {
  const count = head(await getSupabase());
  const results = await Promise.all([
    count(),
    count().eq('is_active', true),
    count().eq('is_active', false),
    count().is('image_path', null),
    count().lt('stock', 0),
  ]);
  const failed = results.find((r) => r.error);
  if (failed?.error) throw toRequestError('cargar los totales', failed.error);
  const [total = 0, published = 0, hidden = 0, withoutPhoto = 0, negativeStock = 0] = results.map(
    (r) => r.count ?? 0,
  );
  return { total, published, hidden, withoutPhoto, negativeStock };
}
