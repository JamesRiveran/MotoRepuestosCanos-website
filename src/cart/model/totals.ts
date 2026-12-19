import type { CartLine } from './cart-line';

/** RN-07: precio unitario × cantidad. */
export function subtotal(line: Pick<CartLine, 'price' | 'quantity'>): number {
  return line.price * line.quantity;
}

/** RN-07: suma de los subtotales. El precio ya es final (lo calcula la base): nunca se calcula IVA aquí. */
export function total(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + subtotal(line), 0);
}

/** Unidades en el carrito (contador del encabezado). */
export function unitCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** «3 productos · 4 unidades». */
export function formatCartCount(lines: readonly CartLine[]): string {
  const products = lines.length;
  const units = unitCount(lines);
  return `${products} ${products === 1 ? 'producto' : 'productos'} · ${units} ${units === 1 ? 'unidad' : 'unidades'}`;
}
