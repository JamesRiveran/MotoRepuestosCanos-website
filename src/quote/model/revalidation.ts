import type { CartLine } from '@/cart';
import { isTaxExempt } from '@/shared/format';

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
  /** Mismo precio final, pero pasó de incluir IVA a exento o al revés (v2.15). */
  | { type: 'tax'; productId: string; name: string; exempt: boolean; price: number }
  | { type: 'removed'; productId: string; name: string };

export type Revalidation = {
  /** Carrito con los datos vigentes: sin los productos retirados y con los precios actuales. */
  lines: CartLine[];
  changes: CartChange[];
};

/**
 * Compara el carrito con la base (RF-33, requerimientos v2.4 y v2.15). Importa que el producto
 * siga visible (si no, se quita) y que el precio final y la tarifa sean los mismos (si cambiaron,
 * se actualizan). Se avisa si cambió el precio final, o si con el mismo precio cambió la indicación
 * de IVA (incluido o exento); un cambio del precio sin IVA o de la tarifa que el cliente no ve
 * (mismo precio y misma indicación) se actualiza sin aviso. El stock no interviene. Nombre y SKU se actualizan sin avisar: el mensaje de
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
    } else if (isTaxExempt(product.taxRate) !== isTaxExempt(line.taxRate)) {
      changes.push({
        type: 'tax',
        productId: line.productId,
        name: product.name,
        exempt: isTaxExempt(product.taxRate),
        price: product.price,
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
