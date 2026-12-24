import { describe, expect, it } from 'vitest';
import type { CartLine } from '@/cart';
import { buildCartMessage, buildProductMessage, buildWorkshopMessage } from './messages';

const lines: CartLine[] = [
  {
    productId: '1',
    sku: 'NGK-C7HSA',
    name: 'Bujía NGK C7HSA',
    price: 2500,
    taxRate: 13,
    imageUrl: null,
    quantity: 2,
  },
  {
    productId: '2',
    sku: 'FIL-001',
    name: 'Filtro de aire',
    price: 3500,
    taxRate: 0,
    imageUrl: null,
    quantity: 1,
  },
];

describe('mensajes de WhatsApp (sección 9)', () => {
  it('desde el carrito: productos, SKU, cantidades, precios con su indicación de IVA, subtotales y total (9.1, v2.15)', () => {
    expect(buildCartMessage(lines)).toBe(
      [
        '¡Hola, Motorepuestos Canos!',
        'Me gustaría solicitar información y confirmar la disponibilidad de los siguientes productos:',
        '',
        '1. Bujía NGK C7HSA',
        '   SKU: NGK-C7HSA',
        '   Cantidad: 2',
        '   Precio unitario: ₡2.500 (IVA incluido)',
        '   Subtotal: ₡5.000',
        '',
        '2. Filtro de aire',
        '   SKU: FIL-001',
        '   Cantidad: 1',
        '   Precio unitario: ₡3.500',
        '   Subtotal: ₡3.500',
        '',
        'Total estimado: ₡8.500',
        '',
        '¿Podrían confirmarme la disponibilidad de estos productos?',
        'Muchas gracias.',
      ].join('\n'),
    );
  });

  it('de un producto: nombre y SKU (9.2)', () => {
    expect(buildProductMessage({ name: 'Bujía NGK C7HSA', sku: 'NGK-C7HSA' })).toBe(
      [
        '¡Hola, Motorepuestos Canos!',
        'Me gustaría consultar información y disponibilidad de este producto:',
        'Bujía NGK C7HSA',
        'SKU: NGK-C7HSA',
        '¿Podrían brindarme más información y confirmar si lo tienen disponible?',
        'Muchas gracias.',
      ].join('\n'),
    );
  });

  it('no pide nombre ni teléfono del cliente ni menciona stock (RF-20, v2.4)', () => {
    const text = buildCartMessage(lines) + buildProductMessage(lines[0]!);
    expect(text).not.toMatch(/teléfono|tu nombre|stock|existencias|agotado/i);
  });
});

describe('mensaje del taller (v2.26, sección 9.3)', () => {
  it('es el aprobado, línea por línea', () => {
    expect(buildWorkshopMessage()).toBe(
      [
        '¡Hola, Motorepuestos Canos!',
        'Me gustaría consultar por el servicio de taller para mi moto.',
        '¿Podrían darme más información?',
        'Muchas gracias.',
      ].join('\n'),
    );
  });
});
