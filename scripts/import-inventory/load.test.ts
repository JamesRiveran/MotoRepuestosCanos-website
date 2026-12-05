// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import type { InventoryItem } from './inventory.ts';
import { buildLoadPlan, hasChanges, toProductRow } from './load.ts';
import { createManifest } from './manifest.ts';
import { planProduct } from './plan.ts';
import { buildReport } from './report.ts';
import { chunks, withRetries } from './retry.ts';

const item = (row: number, sku: string, stock = 1): InventoryItem => ({
  row,
  sku,
  name: 'Bujía NGK CR7HSA',
  stock,
  salePrice: 2190.2655,
  cost: 1500,
});
const planned = (items: InventoryItem[]) =>
  items.map((i) => ({ item: i, product: planProduct(i) }));

describe('buildLoadPlan', () => {
  let n = 0;
  const newId = () => `nuevo-${++n}`;

  it('separa nuevos, existentes por SKU, repetidos del Excel y repetidos de la base', () => {
    const plan = buildLoadPlan(
      planned([
        item(2, 'NUEVO'),
        item(3, 'EXISTE', 5),
        item(4, 'DUP'),
        item(5, 'DUP'),
        item(6, 'DOBLE'),
      ]),
      [
        { id: 'e1', sku: 'EXISTE', price: 2475, stock: 100 },
        { id: 'd1', sku: 'DOBLE', price: 1, stock: 1 },
        { id: 'd2', sku: 'DOBLE', price: 1, stock: 1 },
        { id: 'x', sku: 'DUP', price: 1, stock: 1 },
      ],
      newId,
    );
    expect(plan.inserts.map((i) => i.planned.product.sku)).toEqual(['NUEVO']);
    expect(plan.inserts[0]!.id).toMatch(/^nuevo-/);
    expect(plan.updates).toHaveLength(1);
    expect(plan.updates[0]).toMatchObject({
      id: 'e1',
      before: { price: 2475, stock: 100 },
      after: { price: 2475, stock: 5 },
    });
    expect(hasChanges(plan.updates[0]!)).toBe(true);
    expect(plan.excluded.map((p) => p.item.row)).toEqual([4, 5]);
    expect(plan.conflicts.map((p) => p.product.sku)).toEqual(['DOBLE']);
  });

  it('un existente sin cambios se reconoce pero no cuenta como cambio', () => {
    const plan = buildLoadPlan(
      planned([item(2, 'A', 3)]),
      [{ id: 'a', sku: 'A', price: 2475, stock: 3 }],
      newId,
    );
    expect(hasChanges(plan.updates[0]!)).toBe(false);
  });

  it('la fila del producto nuevo va oculta de forma explícita (la tabla tiene true por defecto)', () => {
    const [p] = planned([item(2, 'A')]);
    expect(toProductRow('id-1', p!.product)).toEqual({
      id: 'id-1',
      sku: 'A',
      name: 'Bujía NGK CR7HSA',
      price: 2475,
      stock: 1,
      is_active: false,
      size: null,
      colors: [],
    });
  });

  it('la lista de lo cargado trae los id nuevos, los valores anteriores y los excluidos', () => {
    const plan = buildLoadPlan(
      planned([item(2, 'N'), item(3, 'E', 7), item(4, 'D'), item(5, 'D')]),
      [{ id: 'e', sku: 'E', price: 100, stock: 1 }],
      () => 'id-n',
    );
    const m = createManifest('inv.xlsx', plan, new Date('2026-12-05T12:00:00Z'));
    expect(m.status).toBe('en curso');
    expect(m.inserted).toEqual([{ id: 'id-n', sku: 'N' }]);
    expect(m.updated).toEqual([
      { id: 'e', sku: 'E', before: { price: 100, stock: 1 }, after: { price: 2475, stock: 7 } },
    ]);
    expect(m.excluded.map((e) => [e.sku, e.row, e.reason])).toEqual([
      ['D', 4, 'SKU repetido en el Excel'],
      ['D', 5, 'SKU repetido en el Excel'],
    ]);
  });

  it('el reporte agrega el resultado de la carga y las hojas de excluidos y actualizados', () => {
    const rows = planned([item(2, 'N'), item(3, 'D'), item(4, 'D')]);
    const load = buildLoadPlan(rows, [], () => 'x');
    const sheets = buildReport('inv.xlsx', rows, [], { mode: 'Prueba', load });
    expect(sheets.slice(0, 3).map((s) => s.name)).toEqual([
      'Resumen',
      'Excluidos de la carga',
      'Existentes actualizados',
    ]);
    expect(sheets[0]!.rows).toContainEqual(['Productos nuevos (entran ocultos)', 1]);
    expect(sheets[1]!.rows).toHaveLength(2);
  });
});

describe('retry', () => {
  it('reintenta hasta que la operación responde', async () => {
    const op = vi.fn().mockRejectedValueOnce(new Error('red')).mockResolvedValue('ok');
    const wait = vi.fn(() => Promise.resolve());
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(withRetries('x', op, [10, 20], wait)).resolves.toBe('ok');
    expect(op).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(10);
  });

  it('al agotar los intentos lanza el último error', async () => {
    const op = vi.fn().mockRejectedValue(new Error('caída'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(withRetries('x', op, [1], () => Promise.resolve())).rejects.toThrow('caída');
    expect(op).toHaveBeenCalledTimes(2);
  });

  it('divide en lotes', () => {
    expect(chunks([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });
});
