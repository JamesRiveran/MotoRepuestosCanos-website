import { describe, expect, it } from 'vitest';
import type { CartLine, CartProduct } from './cart-line';
import { addItem, removeItem, updateQuantity } from './cart-lines';
import { MAX_QUANTITY } from './quantity';

const bujia: CartProduct = {
  productId: 'p1',
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  price: 2475,
  imageUrl: null,
  stockStatus: 'disponible',
};
const filtro: CartProduct = {
  ...bujia,
  productId: 'p2',
  sku: '20535',
  name: 'Filtro de aire',
  price: 2375,
};

describe('addItem', () => {
  it('agrega un producto nuevo con cantidad 1 por defecto', () => {
    expect(addItem([], bujia)).toEqual([{ ...bujia, quantity: 1 }]);
  });

  it('suma la cantidad si el producto ya está y no duplica la línea', () => {
    const lines = addItem(addItem([], bujia, 2), bujia, 3);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(5);
  });

  it('identifica por id: dos productos con el mismo SKU son líneas distintas', () => {
    const sameSku = { ...filtro, sku: bujia.sku };
    expect(addItem(addItem([], bujia), sameSku)).toHaveLength(2);
  });

  it('actualiza los datos del producto con los más recientes al volver a agregarlo', () => {
    const lines = addItem(addItem([], bujia), { ...bujia, price: 2600, stockStatus: 'agotado' });
    expect(lines[0]).toMatchObject({ price: 2600, stockStatus: 'agotado', quantity: 2 });
  });

  it('no pasa del máximo por línea', () => {
    const lines = addItem(addItem([], bujia, MAX_QUANTITY - 1), bujia, 5);
    expect(lines[0]?.quantity).toBe(MAX_QUANTITY);
    expect(addItem([], bujia, 5000)[0]?.quantity).toBe(MAX_QUANTITY);
  });

  it.each([0, -1, 1.5, Number.NaN])('ignora la cantidad inválida %s', (quantity) => {
    const lines = [{ ...bujia, quantity: 1 }];
    expect(addItem(lines, bujia, quantity)).toEqual(lines);
    expect(addItem([], filtro, quantity)).toEqual([]);
  });

  it('no modifica el arreglo original', () => {
    const lines: CartLine[] = [];
    addItem(lines, bujia);
    expect(lines).toEqual([]);
  });
});

describe('updateQuantity', () => {
  const lines = addItem(addItem([], bujia, 2), filtro);

  it('cambia solo la línea indicada', () => {
    const updated = updateQuantity(lines, 'p2', 4);
    expect(updated.map((line) => line.quantity)).toEqual([2, 4]);
  });

  it.each([0, -3, 2.5])('rechaza la cantidad inválida %s', (quantity) => {
    expect(updateQuantity(lines, 'p1', quantity)).toEqual(lines);
  });

  it('ajusta al máximo', () => {
    expect(updateQuantity(lines, 'p1', 10_000)[0]?.quantity).toBe(MAX_QUANTITY);
  });

  it('un id desconocido no cambia nada', () => {
    expect(updateQuantity(lines, 'x', 3)).toEqual(lines);
  });
});

describe('removeItem', () => {
  it('quita la línea y conserva las demás', () => {
    const lines = addItem(addItem([], bujia), filtro);
    expect(removeItem(lines, 'p1').map((line) => line.productId)).toEqual(['p2']);
  });
});
