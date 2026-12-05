import { getSupabase } from '@/shared/supabase';
import type { ProductSaveInput } from '../model';
import { toRequestError } from './request-error';

/**
 * Crea o actualiza el producto con sus categorías y etiquetas en una sola transacción
 * (`admin_save_product`). El stock se guarda siempre como valor absoluto.
 */
export async function saveProduct(input: ProductSaveInput): Promise<string> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc('admin_save_product', {
    p_id: input.id,
    p_sku: input.sku,
    p_name: input.name,
    p_description: input.description ?? '',
    p_price: input.price,
    p_stock: input.stock,
    p_is_active: input.isActive,
    p_size: input.size ?? '',
    p_colors: input.colors,
    p_image_path: input.imagePath ?? '',
    p_category_ids: input.categoryIds,
    p_tag_names: input.tags,
  });
  if (error) throw toRequestError('guardar el producto', error);
  return data;
}
