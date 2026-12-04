import { describe, expect, it } from 'vitest';
import { sanitizeStoredLines } from './persisted-cart';

const valid = {
  productId: 'p1',
  sku: '10458',
  name: 'Bujía',
  price: 2475,
  imageUrl: null,
  quantity: 2,
};

describe('sanitizeStoredLines', () => {
  it('conserva las líneas válidas', () => {
    expect(sanitizeStoredLines([valid])).toEqual([valid]);
  });

  it('descarta lo que no es una lista o no tiene la forma esperada', () => {
    expect(sanitizeStoredLines(null)).toEqual([]);
    expect(sanitizeStoredLines({ lines: [] })).toEqual([]);
    expect(sanitizeStoredLines([{ ...valid, price: 'gratis' }, { productId: 'x' }, 42])).toEqual(
      [],
    );
  });

  it('descarta cantidades inválidas, junta repetidos y ajusta al máximo', () => {
    const lines = sanitizeStoredLines([
      valid,
      { ...valid, quantity: 3 },
      { ...valid, productId: 'p2', quantity: 0 },
      { ...valid, productId: 'p3', quantity: 1.5 },
      { ...valid, productId: 'p4', quantity: 5000 },
    ]);
    expect(lines.map((line) => [line.productId, line.quantity])).toEqual([
      ['p1', 5],
      ['p4', 999],
    ]);
  });

  it('ignora el estado de stock que guardaba la versión anterior', () => {
    const [line] = sanitizeStoredLines([{ ...valid, stockStatus: 'agotado' }]);
    expect(line).toEqual(valid);
    expect(line).not.toHaveProperty('stockStatus');
  });
});
