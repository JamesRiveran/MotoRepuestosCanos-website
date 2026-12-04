import { z } from 'zod';
import type { CartLine } from './cart-line';
import { addItem } from './cart-lines';

/** Clave versionada en localStorage. Si cambia la forma de las líneas, se sube la versión. */
export const CART_STORAGE_KEY = 'canos-cart-v1';

const storedLine = z.object({
  productId: z.string().min(1),
  sku: z.string(),
  name: z.string(),
  price: z.number().finite().nonnegative(),
  imageUrl: z.string().nullable().catch(null),
  // Un estado desconocido no muestra advertencia, como en el catálogo
  stockStatus: z.enum(['disponible', 'agotado', 'posible_agotado']).catch('disponible'),
  quantity: z.number(),
});

/**
 * Recupera las líneas guardadas descartando lo que no tenga la forma esperada (datos viejos o
 * editados a mano). Las cantidades inválidas se descartan y los repetidos se juntan.
 */
export function sanitizeStoredLines(value: unknown): CartLine[] {
  if (!Array.isArray(value)) return [];
  return value.reduce<CartLine[]>((lines, raw) => {
    const parsed = storedLine.safeParse(raw);
    if (!parsed.success) return lines;
    const { quantity, ...product } = parsed.data;
    return addItem(lines, product, quantity);
  }, []);
}
