/**
 * Línea del carrito de cotización. Guarda una copia de los datos del producto al agregarlo;
 * antes de abrir WhatsApp se revalidan contra la base (fase 4, RF-33).
 */
export type CartLine = {
  productId: string;
  sku: string;
  name: string;
  /** Precio final en colones al momento de agregarlo (lo calcula la base, v2.15). */
  price: number;
  /** Tarifa de IVA en % al momento de agregarlo (0 = exento). Solo para la indicación. */
  taxRate: number;
  imageUrl: string | null;
  quantity: number;
};

/** Datos del producto que se agregan al carrito. */
export type CartProduct = Omit<CartLine, 'quantity'>;
