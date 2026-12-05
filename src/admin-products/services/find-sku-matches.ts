import { getSupabase } from '@/shared/supabase';

/** Otros productos con el mismo SKU (sin distinguir mayúsculas), para avisar sin bloquear (RN-01). */
export async function findSkuMatches(
  sku: string,
  excludeId: string,
): Promise<{ id: string; name: string }[]> {
  const supabase = await getSupabase();
  // Escapa los comodines de LIKE para comparar el SKU literal
  const value = sku.trim().replace(/[\\%_]/g, (c) => `\\${c}`);
  if (!value) return [];
  const { data, error } = await supabase
    .from('products')
    .select('id, name')
    .ilike('sku', value)
    .neq('id', excludeId)
    .limit(5);
  if (error) return [];
  return data;
}
