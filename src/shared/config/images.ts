/*
 * Dirección pública de las fotos de productos (Cloudflare R2 con dominio propio, 18-dic). Sin
 * dependencias: también la lee vite.config.ts para la consulta adelantada de la ficha.
 */

/** Por omisión, el dominio del bucket de R2: así una compilación sin la variable no queda sin fotos. */
export const DEFAULT_IMAGES_BASE_URL = 'https://img.motorepuestoscanos.com/';

/**
 * Valida VITE_IMAGES_BASE_URL y la deja terminada en «/». Vacía: la de omisión. Devuelve null si no
 * es una dirección http(s) válida.
 */
export function normalizeImagesBaseUrl(value: unknown): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return DEFAULT_IMAGES_BASE_URL;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    if (url.search || url.hash) return null;
    return url.href.replace(/\/*$/, '/');
  } catch {
    return null;
  }
}
