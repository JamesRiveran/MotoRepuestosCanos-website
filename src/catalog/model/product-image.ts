/** Ancho de la miniatura que se guarda junto a cada foto (tarjetas, carrito, lupa, panel). */
export const THUMBNAIL_WIDTH = 400;
/** Ancho máximo de la foto grande (ficha). */
export const FULL_IMAGE_WIDTH = 1200;

/** Foto subida por el panel: termina en products/{id}/{uuid}.{webp|png|jpg} (sin «-400»). */
const PRODUCT_PHOTO = /\/products\/[^/]+\/[0-9a-f-]{36}\.(webp|png|jpg)$/i;

/** Ruta o URL de la miniatura: «-400» antes de la extensión. */
export function thumbnailOf(pathOrUrl: string): string {
  return pathOrUrl.replace(/(\.[a-z]+)$/i, `-${THUMBNAIL_WIDTH}$1`);
}

export type ProductImageSources = { thumb: string; full: string } | null;

/**
 * Las dos versiones de la foto de un producto, o null si la URL no es de una foto con miniatura
 * (por ejemplo, la vista previa local `blob:` del panel): entonces se usa la URL tal cual.
 */
export function productImageSources(url: string): ProductImageSources {
  if (url.startsWith('blob:') || url.startsWith('data:') || !PRODUCT_PHOTO.test(url)) return null;
  return { thumb: thumbnailOf(url), full: url };
}
