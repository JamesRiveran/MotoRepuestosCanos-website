import { env } from '@/shared/config';
import { supabase } from '@/shared/supabase';

/** URL pública de la foto de un producto, o null si aún no tiene (se muestra la imagen genérica). */
export function getProductImageUrl(imagePath: string | null | undefined): string | null {
  if (!imagePath) return null;
  return supabase.storage.from(env.storageBucket).getPublicUrl(imagePath).data.publicUrl;
}
