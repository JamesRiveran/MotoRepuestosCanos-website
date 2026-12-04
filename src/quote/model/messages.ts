import { subtotal, total, type CartLine } from '@/cart';
import { formatColones } from '@/shared/format';

const GREETING = '¡Hola, Motorepuestos Canos!';

/** Mensaje de la consulta desde el carrito (requerimientos, sección 9.1). */
export function buildCartMessage(lines: readonly CartLine[]): string {
  const items = lines.map((line, index) =>
    [
      `${index + 1}. ${line.name}`,
      `   SKU: ${line.sku}`,
      `   Cantidad: ${line.quantity}`,
      `   Precio unitario: ${formatColones(line.price)}`,
      `   Subtotal: ${formatColones(subtotal(line))}`,
    ].join('\n'),
  );

  return [
    GREETING,
    'Me gustaría solicitar información y confirmar la disponibilidad de los siguientes productos:',
    '',
    items.join('\n\n'),
    '',
    `Total estimado (IVA incluido): ${formatColones(total(lines))}`,
    '',
    '¿Podrían confirmarme la disponibilidad de estos productos?',
    'Muchas gracias.',
  ].join('\n');
}

/** Mensaje de la consulta de un producto individual (requerimientos, sección 9.2). */
export function buildProductMessage(product: { name: string; sku: string }): string {
  return [
    GREETING,
    'Me gustaría consultar información y disponibilidad de este producto:',
    product.name,
    `SKU: ${product.sku}`,
    '¿Podrían brindarme más información y confirmar si lo tienen disponible?',
    'Muchas gracias.',
  ].join('\n');
}
