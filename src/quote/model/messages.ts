import { subtotal, total, type CartLine } from '@/cart';
import { customerTaxNote, formatColones } from '@/shared/format';

const GREETING = '¡Hola, Motorepuestos Canos!';

/** Indicación de IVA en el mensaje: « (IVA incluido)»; los exentos, nada (v2.21). */
const taxNote = (taxRate: number) => {
  const note = customerTaxNote(taxRate);
  return note === null ? '' : ` (${note})`;
};

/** Mensaje de la consulta desde el carrito (requerimientos v2.21, sección 9.1). */
export function buildCartMessage(lines: readonly CartLine[]): string {
  const items = lines.map((line, index) =>
    [
      `${index + 1}. ${line.name}`,
      `   SKU: ${line.sku}`,
      `   Cantidad: ${line.quantity}`,
      `   Precio unitario: ${formatColones(line.price)}${taxNote(line.taxRate)}`,
      `   Subtotal: ${formatColones(subtotal(line))}`,
    ].join('\n'),
  );

  return [
    GREETING,
    'Me gustaría solicitar información y confirmar la disponibilidad de los siguientes productos:',
    '',
    items.join('\n\n'),
    '',
    `Total estimado: ${formatColones(total(lines))}`,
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

/**
 * Mensaje del botón del Taller en el carrusel del inicio (requerimientos v2.26, sección 9.3). El
 * taller no tiene más funciones en el sitio: solo se le escribe por WhatsApp.
 */
export function buildWorkshopMessage(): string {
  return [
    GREETING,
    'Me gustaría consultar por el servicio de taller para mi moto.',
    '¿Podrían darme más información?',
    'Muchas gracias.',
  ].join('\n');
}
