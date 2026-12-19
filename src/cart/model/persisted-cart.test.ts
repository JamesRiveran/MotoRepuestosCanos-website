import { describe, expect, it } from 'vitest';
import { migrateLegacyImageUrl, sanitizeStoredLines } from './persisted-cart';

const valid = {
  productId: 'p1',
  sku: '10458',
  name: 'Bujía',
  price: 2475,
  taxRate: 0,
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

describe('tarifa de IVA guardada (v2.15)', () => {
  it('una línea guardada antes de la v2.15 (sin tarifa) toma 13 %', () => {
    const { taxRate: _ignored, ...legacy } = valid;
    expect(sanitizeStoredLines([legacy])).toEqual([{ ...valid, taxRate: 13 }]);
  });

  it('descarta una tarifa inválida', () => {
    expect(
      sanitizeStoredLines([
        { ...valid, taxRate: -1 },
        { ...valid, taxRate: '13' },
      ]),
    ).toEqual([]);
  });
});

describe('migrateLegacyImageUrl (fotos movidas a R2 el 18-dic)', () => {
  const legacy =
    'https://abc.supabase.co/storage/v1/object/public/product-images/products/p1/foto.webp';

  it('cambia la dirección de Supabase Storage por la de R2 con la misma ruta', () => {
    expect(migrateLegacyImageUrl(legacy, 'https://img.ejemplo.com/')).toBe(
      'https://img.ejemplo.com/products/p1/foto.webp',
    );
    const [line] = sanitizeStoredLines(
      [{ ...valid, imageUrl: legacy }],
      'https://img.ejemplo.com/',
    );
    expect(line?.imageUrl).toBe('https://img.ejemplo.com/products/p1/foto.webp');
  });

  it('deja igual una dirección que ya es de R2 u otra cualquiera', () => {
    const current = 'https://img.ejemplo.com/products/p1/foto.webp';
    expect(migrateLegacyImageUrl(current, 'https://img.ejemplo.com/')).toBe(current);
    expect(migrateLegacyImageUrl(legacy)).toBe(legacy);
  });
});
