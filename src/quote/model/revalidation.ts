import type { CartLine } from '@/cart';

/** Datos vigentes de un producto visible, tal como están en la base al momento de consultar. */
export type CurrentProduct = {
  id: string;
  sku: string;
  name: string;
  price: number;
  /** Tarifa de IVA en % (0 = exento). */
  taxRate: number;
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
 * Compara el carrito con la base (RF-33, requerimientos v2.4, v2.15 y v2.21). Importa que el
 * producto siga visible (si no, se quita) y que el precio final y la tarifa sean los mismos (si
 * cambiaron, se actualizan). Solo se avisa si cambió el precio final: un cambio de la tarifa con el
 * mismo precio final (también de incluir IVA a exento o al revés, v2.21) se actualiza sin aviso,
 * porque el cliente paga lo mismo y nunca se le dice que un producto es exento. El stock no
 * interviene. Nombre y SKU se actualizan sin avisar: el mensaje de WhatsApp debe llevar los datos
 * vigentes.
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
    updated.push({
      ...line,
      sku: product.sku,
      name: product.name,
      price: product.price,
      taxRate: product.taxRate,
    });
  }

  return { lines: updated, changes };
}
