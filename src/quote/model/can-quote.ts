import { isValidQuantity, type CartLine } from '@/cart';

/** RF-18: no se consulta desde un carrito vacío o con cantidades inválidas. */
export function canQuote(lines: readonly CartLine[]): boolean {
  return lines.length > 0 && lines.every((line) => isValidQuantity(line.quantity));
}
