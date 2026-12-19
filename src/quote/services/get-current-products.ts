import { getSupabase } from '@/shared/supabase';
import type { CurrentProduct } from '../model';

/**
 * Datos vigentes de los productos del carrito que siguen visibles (RF-33).
 * Por id (el SKU puede repetirse), con el precio final y la tarifa (v2.15), y nada de stock: no se muestra al cliente (v2.4).
 */
export async function getCurrentProducts(ids: readonly string[]): Promise<CurrentProduct[]> {
  const supabase = await getSupabase();
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from('products')
    .select('id, sku, name, price, tax_rate')
    .in('id', [...ids])
    .eq('is_active', true);

  if (error) throw new Error(`No se pudo verificar el carrito: ${error.message}`);
  return data.map(({ tax_rate, ...row }) => ({
    ...row,
    price: Number(row.price),
    taxRate: Number(tax_rate),
  }));
}
