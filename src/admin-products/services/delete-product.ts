import { getSupabase } from '@/shared/supabase';
import { AdminRequestError } from '../model';
import { removeProductImage } from './product-image';
import { toRequestError } from './request-error';

/**
 * Retira el producto (RF-26): borra el registro (sus categorías y etiquetas se borran en cascada)
 * y luego su foto. Devuelve false si el registro se borró pero la foto no.
 */
export async function deleteProduct(
  id: string,
  imagePath: string | null,
): Promise<{ imageRemoved: boolean }> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.from('products').delete().eq('id', id).select('id');
  if (error) throw toRequestError('eliminar el producto', error);
  if (data.length === 0) throw new AdminRequestError('eliminar el producto', null);
  if (!imagePath) return { imageRemoved: true };
  return { imageRemoved: await removeProductImage(imagePath) };
}
