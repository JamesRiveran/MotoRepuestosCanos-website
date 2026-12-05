import { env } from '@/shared/config';

/**
 * URL pública de la foto de un producto, o null si aún no tiene (se muestra la imagen genérica).
 * Se arma como la arma Supabase Storage (`getPublicUrl`), sin cargar su librería: el catálogo
 * pinta las tarjetas sin esperar al cliente.
 */
export function getProductImageUrl(imagePath: string | null | undefined): string | null {
  if (!imagePath) return null;
  const base = env.supabaseUrl.replace(/\/+$/, '');
  const path = imagePath.replace(/^\/+/, '');
  return encodeURI(`${base}/storage/v1/object/public/${env.storageBucket}/${path}`);
}
