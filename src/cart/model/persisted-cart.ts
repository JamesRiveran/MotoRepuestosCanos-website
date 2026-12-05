import type { CartLine } from './cart-line';
import { addItem } from './cart-lines';

/** Clave versionada en localStorage. Si cambia la forma de las líneas, se sube la versión. */
export const CART_STORAGE_KEY = 'canos-cart-v1';

type StoredLine = Omit<CartLine, 'quantity'> & { quantity: number };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Una línea guardada con la forma esperada, o null. Escrita a mano (sin Zod): el carrito se lee al
 * arrancar el sitio y la librería pesaría en el paquete inicial. La cantidad se valida al agregar.
 */
function parseStoredLine(raw: unknown): StoredLine | null {
  if (!isRecord(raw)) return null;
  const { productId, sku, name, price, imageUrl, quantity } = raw;
  if (typeof productId !== 'string' || productId.length === 0) return null;
  if (typeof sku !== 'string' || typeof name !== 'string') return null;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) return null;
  if (typeof quantity !== 'number') return null;
  return {
    productId,
    sku,
    name,
    price,
    imageUrl: typeof imageUrl === 'string' ? imageUrl : null,
    quantity,
  };
}

/**
 * Recupera las líneas guardadas descartando lo que no tenga la forma esperada (datos viejos o
 * editados a mano). Las cantidades inválidas se descartan y los repetidos se juntan. Campos
 * de más (como el estado de stock que guardaba la primera versión) se ignoran.
 */
export function sanitizeStoredLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.reduce<CartLine[]>((lines, raw) => {
    const parsed = parseStoredLine(raw);
    if (!parsed) return lines;
    const { quantity, ...product } = parsed;
    return addItem(lines, product, quantity);
  }, []);
}
