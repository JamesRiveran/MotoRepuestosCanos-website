import { describe, expect, it } from 'vitest';
import type { CartLine } from '@/cart';
import { revalidateLines, type CurrentProduct } from './revalidation';

const line = (productId: string, price: number, quantity = 1): CartLine => ({
  productId,
  sku: `SKU-${productId}`,
  name: `Producto ${productId}`,
  price,
  imageUrl: null,
  quantity,
});
const current = (id: string, price: number): CurrentProduct => ({
  id,
  sku: `SKU-${id}`,
  name: `Producto ${id}`,
  price,
});

describe('revalidateLines (RF-33, v2.4)', () => {
  it('sin cambios: mismas líneas y ningún aviso', () => {
    const lines = [line('a', 2475, 2), line('b', 1975)];
    expect(revalidateLines(lines, [current('a', 2475), current('b', 1975)])).toEqual({
      lines,
      changes: [],
    });
  });

  it('precio cambiado: se actualiza y se informa antes y después', () => {
    const result = revalidateLines([line('a', 1975, 3)], [current('a', 2150)]);
    expect(result.lines).toEqual([{ ...line('a', 2150, 3) }]);
    expect(result.changes).toEqual([
      { type: 'price', productId: 'a', name: 'Producto a', before: 1975, after: 2150 },
    ]);
  });

  it('producto oculto o eliminado por el administrador: se quita y se informa', () => {
    const result = revalidateLines([line('a', 100), line('b', 200)], [current('b', 200)]);
    expect(result.lines.map((l) => l.productId)).toEqual(['b']);
    expect(result.changes).toEqual([{ type: 'removed', productId: 'a', name: 'Producto a' }]);
  });

  it('todos retirados: carrito vacío', () => {
    const result = revalidateLines([line('a', 100)], []);
    expect(result.lines).toEqual([]);
    expect(result.changes).toHaveLength(1);
  });

  it('nombre o SKU actualizados se corrigen sin aviso; la cantidad se conserva', () => {
    const result = revalidateLines(
      [line('a', 100, 4)],
      [{ id: 'a', sku: 'NUEVO', name: 'Nombre nuevo', price: 100 }],
    );
    expect(result.changes).toEqual([]);
    expect(result.lines[0]).toMatchObject({ sku: 'NUEVO', name: 'Nombre nuevo', quantity: 4 });
  });

  it('identifica por id aunque dos productos compartan SKU', () => {
    const lines = [line('a', 100), { ...line('b', 300), sku: 'SKU-a' }];
    const result = revalidateLines(lines, [
      current('a', 100),
      { ...current('b', 350), sku: 'SKU-a' },
    ]);
    expect(result.changes).toEqual([
      { type: 'price', productId: 'b', name: 'Producto b', before: 300, after: 350 },
    ]);
  });
});
