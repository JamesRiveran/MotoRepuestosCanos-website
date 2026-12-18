import { env } from '@/shared/config';

/**
 * URL pública de la foto de un producto (la de 1200 px), o null si aún no tiene (se muestra la
 * imagen genérica). Las fotos están en Cloudflare R2 con la misma ruta de `image_path`
 * (products/{id}/{uuid}.{ext}); la miniatura de 400 px la deduce `productImageSources`.
 */
export function getProductImageUrl(imagePath: string | null | undefined): string | null {
  if (!imagePath) return null;
  const path = imagePath.replace(/^\/+/, '');
  return encodeURI(`${env.imagesBaseUrl}${path}`);
}
