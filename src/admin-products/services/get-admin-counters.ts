import { supabase } from '@/shared/supabase';
import type { AdminCounters } from '../model';
import { toRequestError } from './request-error';

const head = () => supabase.rpc('admin_products', {}, { count: 'exact', head: true }).select('id');

/** Cifras de la cabecera del panel. */
export async function getAdminCounters(): Promise<AdminCounters> {
  const results = await Promise.all([
    head(),
    head().eq('is_active', true),
    head().eq('is_active', false),
    head().is('image_path', null),
    head().lt('stock', 0),
  ]);
  const failed = results.find((r) => r.error);
  if (failed?.error) throw toRequestError('cargar los totales', failed.error);
  const [total = 0, published = 0, hidden = 0, withoutPhoto = 0, negativeStock = 0] = results.map(
    (r) => r.count ?? 0,
  );
  return { total, published, hidden, withoutPhoto, negativeStock };
}
