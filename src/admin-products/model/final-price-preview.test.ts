import { describe, expect, it } from 'vitest';
import { finalPricePreviewText } from './product-form';

describe('vista previa del precio en el formulario (v2.21)', () => {
  it('con IVA: «El cliente verá: ₡X · IVA incluido»', () => {
    expect(finalPricePreviewText(1130, 13)).toBe('El cliente verá: ₡1.130 · IVA incluido');
  });

  it('exento: el panel lo dice, pero aclara que el cliente no ve nota', () => {
    expect(finalPricePreviewText(1000, 0)).toBe(
      'El cliente verá: ₡1.000 (sin nota de IVA por ser exento)',
    );
  });
});
