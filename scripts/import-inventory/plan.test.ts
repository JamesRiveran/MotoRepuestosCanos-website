// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseInventory, type InventoryItem } from './inventory.ts';
import { planProduct, roundBasePrice } from './plan.ts';
import { buildReport, findIssues } from './report.ts';
import type { Cell } from './xlsx.ts';

const HEADER: Cell[] = [
  'Codigo Articulo',
  'Nombre',
  'Cantidad Actual',
  'Moneda Venta',
  'Precio Venta 1',
  'Precio Costo',
  'Limite Descuento',
];

const item = (over: Partial<InventoryItem>): InventoryItem => ({
  row: 2,
  sku: '10001',
  name: 'Bujía NGK CR7HSA',
  stock: 3,
  salePrice: 2190.2655,
  cost: 1500,
  ...over,
});

describe('parseInventory', () => {
  it('lee las columnas por nombre e ignora las desconocidas', () => {
    const rows: Cell[][] = [HEADER, ['10001', ' Llanta  275-18 ', 0, 1, 15907.0796, 11978, 0]];
    const { items, rejected } = parseInventory(rows);
    expect(rejected).toEqual([]);
    expect(items).toEqual([
      {
        row: 2,
        sku: '10001',
        name: 'Llanta  275-18',
        stock: 0,
        salePrice: 15907.0796,
        cost: 11978,
      },
    ]);
  });

  it('falla con un mensaje claro si falta una columna obligatoria', () => {
    expect(() => parseInventory([['Codigo Articulo', 'Nombre']])).toThrow(
      /Cantidad Actual, Precio Venta 1/,
    );
  });

  it('aparta las filas que no se pueden cargar y salta las vacías', () => {
    const rows: Cell[][] = [
      HEADER,
      ['', 'Sin código', 1, 1, 100, 50],
      [null, null, null],
      ['2', 'Sin precio', 1, 1, 0, 0],
    ];
    const { items, rejected } = parseInventory(rows);
    expect(items).toEqual([]);
    expect(rejected.map((r) => [r.row, r.problem])).toEqual([
      [2, 'Sin código de artículo'],
      [4, 'Precio de venta 1 vacío o en cero'],
    ]);
  });
});

describe('planProduct', () => {
  it('precio sin IVA = precio de venta 1 con 4 decimales; el precio final lo calcula la base (v2.15)', () => {
    expect(roundBasePrice(15907.0796)).toBe(15907.0796);
    expect(roundBasePrice(840.708)).toBe(840.708);
    expect(roundBasePrice(2190.265512)).toBe(2190.2655);
  });

  it('todo entra oculto, con el stock tal cual y sin talla ni colores fuera de cascos', () => {
    const p = planProduct(item({ name: 'Guante  LS2 Dart 2 negro talla XXL', stock: -1.5 }));
    expect(p).toEqual({
      sku: '10001',
      name: 'Guante LS2 Dart 2 negro talla XXL',
      basePrice: 2190.2655,
      stock: -1.5,
      categorySlug: 'equipo-del-motociclista--guantes',
      size: null,
      colors: [],
      isActive: false,
    });
  });

  it('en cascos llena talla y colores desde el nombre', () => {
    const p = planProduct(item({ name: 'Casco LS2 Flash FF802 BLANCO AZUL S' }));
    expect(p).toMatchObject({ categorySlug: 'cascos', size: 'S', colors: ['Blanco', 'Azul'] });
  });

  it('el stock se guarda con 3 decimales, como la columna de la base', () => {
    expect(planProduct(item({ stock: 2.99999999 })).stock).toBe(3);
    expect(planProduct(item({ stock: -6.05 })).stock).toBe(-6.05);
  });
});

const RUN = { mode: 'Prueba', load: null };

describe('reporte', () => {
  const planned = [
    item({ row: 2, sku: 'A', stock: -2 }),
    item({ row: 3, sku: 'A', stock: 0.5 }),
    item({ row: 4, sku: 'B', salePrice: 100, cost: 200 }),
    item({ row: 5, sku: 'C', name: 'Pieza rara' }),
    item({ row: 6, sku: 'D', name: 'Casco LS2 FF802 NEGRO M' }),
    item({ row: 7, sku: 'E', cost: null }),
  ].map((i) => ({ item: i, product: planProduct(i) }));

  it('encuentra cada caso para revisión sin corregir nada', () => {
    const f = findIssues(planned);
    expect(f.duplicateSkus.map((p) => p.item.row)).toEqual([2, 3]);
    expect(f.negativeStock.map((p) => p.product.sku)).toEqual(['A']);
    expect(f.decimalStock.map((p) => p.item.row)).toEqual([3]);
    expect(f.belowCost.map((p) => p.product.sku)).toEqual(['B']);
    expect(f.otherParts.map((p) => p.product.sku)).toEqual(['C']);
    expect(f.helmetsWithoutType.map((p) => p.product.sku)).toEqual(['D']);
  });

  it('arma las hojas del reporte con el resumen primero', () => {
    const sheets = buildReport('inventario.xlsx', planned, [], RUN);
    expect(sheets.map((s) => s.name)).toEqual([
      'Resumen',
      'SKU repetidos',
      'Stock negativo',
      'Stock decimal',
      'Precio menor al costo',
      'Otros repuestos',
      'Cascos sin tipo',
      'Clasificación completa',
    ]);
    const summary = sheets[0]!.rows;
    expect(summary).toContainEqual(['Artículos que se cargarían', 6]);
    expect(summary).toContainEqual(['SKU repetidos (códigos distintos)', 1]);
    expect(sheets[4]!.rows).toEqual([['B', 'Bujía NGK CR7HSA', 4, 200, 100, -100]]);
  });

  it('agrega la hoja de filas rechazadas solo si hay', () => {
    const sheets = buildReport(
      'x.xlsx',
      planned,
      [{ row: 9, sku: '', name: 'X', problem: 'Sin código de artículo' }],
      RUN,
    );
    expect(sheets.at(-1)!.name).toBe('No se pueden cargar');
  });
});
