import type { CartLine } from './cart-line';
import { addItem } from './cart-lines';

/** Clave versionada en localStorage. Si cambia la forma de las líneas, se sube la versión. */
export const CART_STORAGE_KEY = 'canos-cart-v1';

type StoredLine = Omit<CartLine, 'quantity'> & { quantity: number };

/** Foto guardada con la dirección de Supabase Storage (antes del 18-dic): su ruta, o null. */
const LEGACY_IMAGE_URL =
  /^https:\/\/[^/]+\/storage\/v1\/object\/public\/product-images\/(products\/.+)$/;

/**
 * Las fotos pasaron de Supabase Storage a Cloudflare R2 con la misma ruta (18-dic): un carrito
 * guardado antes conserva la dirección vieja y se cambia a la nueva para que la foto se siga viendo
 * cuando se retire el bucket de Supabase. Sin `imagesBaseUrl`, o con otra dirección, queda igual.
 */
export function migrateLegacyImageUrl(url: string, imagesBaseUrl?: string): string {
  const path = imagesBaseUrl ? LEGACY_IMAGE_URL.exec(url)?.[1] : undefined;
  return path ? `${imagesBaseUrl}${path}` : url;
}

/**
 * Tarifa de las líneas guardadas antes de la v2.15, que no la traían: 13 %, la de todos los
 * productos al publicar el cambio. La revalidación antes de WhatsApp trae la vigente.
 */
export const LEGACY_TAX_RATE = 13;

const isValidTaxRate = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Una línea guardada con la forma esperada, o null. Escrita a mano (sin Zod): el carrito se lee al
 * arrancar el sitio y la librería pesaría en el paquete inicial. La cantidad se valida al agregar.
 */
function parseStoredLine(raw: unknown, imagesBaseUrl?: string): StoredLine | null {
  if (!isRecord(raw)) return null;
  const { productId, sku, name, price, taxRate, imageUrl, quantity } = raw;
  if (typeof productId !== 'string' || productId.length === 0) return null;
  if (typeof sku !== 'string' || typeof name !== 'string') return null;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return null;
  if (typeof quantity !== 'number') return null;
  if (taxRate !== undefined && !isValidTaxRate(taxRate)) return null;
  return {
    productId,
    sku,
    name,
    price,
    taxRate: taxRate ?? LEGACY_TAX_RATE,
    imageUrl: typeof imageUrl === 'string' ? migrateLegacyImageUrl(imageUrl, imagesBaseUrl) : null,
    quantity,
  };
}

/**
 * Recupera las líneas guardadas descartando lo que no tenga la forma esperada (datos viejos o
 * editados a mano). Las cantidades inválidas se descartan y los repetidos se juntan. Campos
 * de más (como el estado de stock que guardaba la primera versión) se ignoran.
 */
export function sanitizeStoredLines(value: unknown, imagesBaseUrl?: string): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.reduce<CartLine[]>((lines, raw) => {
    const parsed = parseStoredLine(raw, imagesBaseUrl);
    if (!parsed) return lines;
    const { quantity, ...product } = parsed;
    return addItem(lines, product, quantity);
  }, []);
}
