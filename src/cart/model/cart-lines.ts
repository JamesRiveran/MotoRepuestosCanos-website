import type { CartLine, CartProduct } from './cart-line';
import { clampQuantity, MAX_QUANTITY } from './quantity';

/**
 * Agrega un producto. Si ya está en el carrito, suma la cantidad (sin pasar del máximo) y actualiza
 * sus datos con los más recientes; no se duplica la línea (identifica por id, nunca por SKU).
 * Una cantidad inválida no cambia nada.
 */
export function addItem(
  lines: readonly CartLine[],
  product: CartProduct,
  quantity = 1,
): CartLine[] {
  const amount = clampQuantity(quantity);
  if (amount === null) return [...lines];

  const existing = lines.find((line) => line.productId === product.productId);
  if (!existing) return [...lines, { ...product, quantity: amount }];

  return lines.map((line) =>
    line === existing
      ? { ...product, quantity: Math.min(existing.quantity + amount, MAX_QUANTITY) }
      : line,
  );
}

/** Cambia la cantidad de una línea (ajustada al máximo). Una cantidad inválida no cambia nada. */
export function updateQuantity(
  lines: readonly CartLine[],
  productId: string,
  quantity: number,
): CartLine[] {
  const amount = clampQuantity(quantity);
  if (amount === null) return [...lines];
  return lines.map((line) => (line.productId === productId ? { ...line, quantity: amount } : line));
}

/** Quita una línea del carrito. */
export function removeItem(lines: readonly CartLine[], productId: string): CartLine[] {
  return lines.filter((line) => line.productId !== productId);
}
