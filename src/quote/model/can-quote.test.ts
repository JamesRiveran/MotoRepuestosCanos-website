import { describe, expect, it } from 'vitest';
import type { CartLine } from '@/cart';
import { canQuote } from './can-quote';

const line = (quantity: number): CartLine => ({
  productId: 'a',
  sku: 'A',
  name: 'A',
  price: 100,
  taxRate: 13,
  imageUrl: null,
  quantity,
});

describe('canQuote (RF-18)', () => {
  it('no permite consultar con el carrito vacío o cantidades inválidas', () => {
    expect(canQuote([])).toBe(false);
    expect(canQuote([line(0)])).toBe(false);
    expect(canQuote([line(1.5)])).toBe(false);
    expect(canQuote([line(2)])).toBe(true);
  });
});
