import { getSupabase } from '@/shared/supabase';
import type { AdminProduct } from '../model';
import { ADMIN_PRODUCT_COLUMNS } from './admin-products-query';
import { toRequestError } from './request-error';
import { toAdminProduct, type AdminProductRow } from './to-admin-product';

/** Un producto con stock, categorías y etiquetas para editarlo. null si no existe. */
export async function getAdminProduct(id: string): Promise<AdminProduct | null> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .rpc('admin_products')
    .select(ADMIN_PRODUCT_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw toRequestError('cargar el producto', error);
  return data ? toAdminProduct(data as unknown as AdminProductRow) : null;
}
