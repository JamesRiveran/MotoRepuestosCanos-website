import { describe, expect, it } from 'vitest';
import type { CartLine } from './cart-line';
import { formatCartCount, subtotal, total, unitCount } from './totals';

const line = (price: number, quantity: number, id = String(price)): CartLine => ({
  productId: id,
  sku: id,
  name: id,
  price,
  imageUrl: null,
  stockStatus: 'disponible',
  quantity,
});

describe('totales del carrito', () => {
  const lines = [line(2475, 2), line(1975, 1), line(2375, 1)];

  it('subtotal = precio × cantidad', () => {
    expect(subtotal(lines[0]!)).toBe(4950);
  });

  it('total = suma de subtotales, sin calcular impuestos', () => {
    expect(total(lines)).toBe(9300);
    expect(total([])).toBe(0);
  });

  it('cuenta las unidades', () => {
    expect(unitCount(lines)).toBe(4);
    expect(unitCount([])).toBe(0);
  });

  it('resume productos y unidades en singular y plural', () => {
    expect(formatCartCount(lines)).toBe('3 productos · 4 unidades');
    expect(formatCartCount([line(100, 1)])).toBe('1 producto · 1 unidad');
  });
});
