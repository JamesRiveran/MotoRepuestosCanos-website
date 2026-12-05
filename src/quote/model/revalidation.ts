import type { CartLine } from '@/cart';

/** Datos vigentes de un producto visible, tal como están en la base al momento de consultar. */
export type CurrentProduct = {
  id: string;
  sku: string;
  name: string;
  price: number;
};

/** Cambio que se le explica al cliente antes de continuar (RF-33). */
export type CartChange =
  | { type: 'price'; productId: string; name: string; before: number; after: number }
  | { type: 'removed'; productId: string; name: string };

export type Revalidation = {
  /** Carrito con los datos vigentes: sin los productos retirados y con los precios actuales. */
  lines: CartLine[];
  changes: CartChange[];
};

/**
 * Compara el carrito con la base (RF-33, requerimientos v2.4). Solo importan dos cosas:
 * que el producto siga visible (si no, se quita) y que el precio sea el mismo (si cambió, se
 * actualiza). El stock no interviene. Nombre y SKU se actualizan sin avisar: el mensaje de
 * WhatsApp debe llevar los datos vigentes.
 */
export function revalidateLines(
  lines: readonly CartLine[],
  current: readonly CurrentProduct[],
): Revalidation {
  const byId = new Map(current.map((product) => [product.id, product]));
  const changes: CartChange[] = [];
  const updated: CartLine[] = [];

  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product) {
      changes.push({ type: 'removed', productId: line.productId, name: line.name });
      continue;
    }
    if (product.price !== line.price) {
      changes.push({
        type: 'price',
        productId: line.productId,
        name: product.name,
        before: line.price,
        after: product.price,
      });
    }
    updated.push({ ...line, sku: product.sku, name: product.name, price: product.price });
  }

  return { lines: updated, changes };
}
