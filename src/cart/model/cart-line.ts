/**
 * Línea del carrito de cotización. Guarda una copia de los datos del producto al agregarlo;
 * antes de abrir WhatsApp se revalidan contra la base (fase 4, RF-33).
 */
export type CartLine = {
  productId: string;
  sku: string;
  name: string;
  /** Precio final en colones al momento de agregarlo (ya incluye el impuesto). */
  price: number;
  imageUrl: string | null;
  quantity: number;
};

/** Datos del producto que se agregan al carrito. */
export type CartProduct = Omit<CartLine, 'quantity'>;
