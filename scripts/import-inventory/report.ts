/**
 * Reporte para el negocio: resumen y una hoja por tipo de revisión (plan de desarrollo, fase 8,
 * tareas 3 y 6). Nada se corrige: solo se lista. Los productos nuevos entran con tarifa 13 y los
 * existentes conservan la suya (requerimientos v2.15).
 */
import { categoryPath } from './categories.ts';
import { OTHER_PARTS } from './classify.ts';
import { HELMETS_WITHOUT_TYPE } from './helmets.ts';
import type { RowProblem } from './inventory.ts';
import { hasChanges, type LoadPlan } from './load.ts';
import { isHelmetCategory, type PlannedItem } from './plan.ts';

export type Column = { header: string; width: number; format?: 'colones' | 'decimal' | 'integer' };
export type SheetValue = string | number | null;
export type Sheet = { name: string; columns: Column[]; rows: SheetValue[][] };

export type ReportFindings = {
  duplicateSkus: PlannedItem[];
  negativeStock: PlannedItem[];
  decimalStock: PlannedItem[];
  belowCost: PlannedItem[];
  otherParts: PlannedItem[];
  helmetsWithoutType: PlannedItem[];
};

export function findIssues(planned: readonly PlannedItem[]): ReportFindings {
  const skuCount = new Map<string, number>();
  for (const { product } of planned)
    skuCount.set(product.sku, (skuCount.get(product.sku) ?? 0) + 1);
  return {
    duplicateSkus: planned
      .filter(({ product }) => (skuCount.get(product.sku) ?? 0) > 1)
      .sort((a, b) => a.product.sku.localeCompare(b.product.sku) || a.item.row - b.item.row),
    negativeStock: planned.filter(({ product }) => product.stock < 0),
    decimalStock: planned.filter(({ product }) => !Number.isInteger(product.stock)),
    belowCost: planned.filter(({ item }) => item.cost !== null && item.salePrice < item.cost),
    otherParts: planned.filter(({ product }) => product.categorySlug === OTHER_PARTS),
    helmetsWithoutType: planned.filter(
      ({ product }) => product.categorySlug === HELMETS_WITHOUT_TYPE,
    ),
  };
}

const SKU: Column = { header: 'SKU', width: 10 };
const NAME: Column = { header: 'Nombre', width: 60 };
const ROW: Column = { header: 'Fila en el Excel', width: 9, format: 'integer' };
const STOCK: Column = { header: 'Cantidad actual', width: 11, format: 'decimal' };
const PRICE: Column = { header: 'Precio sin IVA (₡)', width: 16, format: 'decimal' };
const CATEGORY: Column = { header: 'Categoría asignada', width: 50 };

const pathText = (slug: string) => categoryPath(slug).join(' › ');
const base = ({ item, product }: PlannedItem): SheetValue[] => [
  product.sku,
  product.name,
  item.row,
];

/** Datos de la corrida: modo y, si se comparó con la base, qué se inserta, actualiza o excluye. */
export type RunInfo = { mode: string; load: LoadPlan | null };

function loadRows(load: LoadPlan | null): SheetValue[][] {
  if (!load) return [];
  return [
    [],
    ['Resultado de la carga', 'Cantidad'],
    ['Productos nuevos (entran ocultos)', load.inserts.length],
    ['Productos existentes reconocidos por SKU (solo precio y stock)', load.updates.length],
    ['   … con algún cambio de precio o stock', load.updates.filter(hasChanges).length],
    ['Excluidos: SKU repetido en el Excel (hoja «Excluidos de la carga»)', load.excluded.length],
    ['Excluidos: SKU repetido en la base', load.conflicts.length],
  ];
}

function summarySheet(
  source: string,
  planned: readonly PlannedItem[],
  rejected: readonly RowProblem[],
  f: ReportFindings,
  run: RunInfo,
): Sheet {
  const bySection = new Map<string, number>();
  for (const { product } of planned) {
    const section = categoryPath(product.categorySlug)[0]!;
    bySection.set(section, (bySection.get(section) ?? 0) + 1);
  }
  const helmets = planned.filter(({ product }) => isHelmetCategory(product.categorySlug));
  const rows: SheetValue[][] = [
    ['Archivo', source],
    ['Generado', new Date().toLocaleString('es-CR', { timeZone: 'America/Costa_Rica' })],
    ['Modo', run.mode],
    [],
    ['Artículos en el Excel', planned.length + rejected.length],
    ['Artículos que se cargarían', planned.length],
    ['Filas que no se pueden cargar', rejected.length],
    ['Todos entran ocultos', 'Sí: el administrador los publica desde el panel'],
    ...loadRows(run.load),
    [],
    ['Para revisión del negocio', 'Cantidad'],
    ['SKU repetidos (filas)', f.duplicateSkus.length],
    ['SKU repetidos (códigos distintos)', new Set(f.duplicateSkus.map((p) => p.product.sku)).size],
    ['Stock negativo', f.negativeStock.length],
    ['Stock con decimales', f.decimalStock.length],
    ['Precio de venta menor al costo', f.belowCost.length],
    ['En «Otros repuestos» (clasificar a mano)', f.otherParts.length],
    ['Cascos sin tipo identificado', f.helmetsWithoutType.length],
    ['Cascos sin talla detectada', helmets.filter(({ product }) => product.size === null).length],
    [
      'Cascos sin color detectado',
      helmets.filter(({ product }) => product.colors.length === 0).length,
    ],
    [],
    ['Artículos por sección', 'Cantidad'],
    ...[...bySection].sort((a, b) => b[1] - a[1]),
    [],
    ['Notas', ''],
    [
      '• Precio sin IVA = Precio Venta 1. Los nuevos entran con tarifa 13 %; los existentes conservan su tarifa. El precio final lo calcula la base.',
      '',
    ],
    ['• El costo solo aparece en este reporte; nunca se carga en la página.', ''],
    [
      '• La categoría sale del nombre por palabras clave; el administrador la corrige desde el panel.',
      '',
    ],
    [
      '• Talla y colores se toman del nombre solo en cascos. Otros productos no reciben etiquetas automáticas.',
      '',
    ],
  ];
  return {
    name: 'Resumen',
    columns: [
      { header: 'Dato', width: 58 },
      { header: 'Valor', width: 48 },
    ],
    rows,
  };
}

/** Hojas del reporte, en el orden en que se leen. */
export function buildReport(
  source: string,
  planned: readonly PlannedItem[],
  rejected: readonly RowProblem[],
  run: RunInfo,
): Sheet[] {
  const f = findIssues(planned);
  const sheets: Sheet[] = [
    summarySheet(source, planned, rejected, f, run),
    {
      name: 'SKU repetidos',
      columns: [SKU, NAME, ROW, STOCK, PRICE],
      rows: f.duplicateSkus.map((p) => [...base(p), p.product.stock, p.product.basePrice]),
    },
    {
      name: 'Stock negativo',
      columns: [SKU, NAME, ROW, STOCK],
      rows: f.negativeStock.map((p) => [...base(p), p.product.stock]),
    },
    {
      name: 'Stock decimal',
      columns: [SKU, NAME, ROW, STOCK],
      rows: f.decimalStock.map((p) => [...base(p), p.product.stock]),
    },
    {
      name: 'Precio menor al costo',
      columns: [
        SKU,
        NAME,
        ROW,
        { header: 'Costo (₡)', width: 14, format: 'colones' },
        { header: 'Precio Venta 1 sin IVA (₡)', width: 16, format: 'colones' },
        { header: 'Diferencia venta − costo (₡)', width: 16, format: 'colones' },
      ],
      rows: f.belowCost.map((p) => [
        ...base(p),
        p.item.cost,
        p.item.salePrice,
        Math.round((p.item.salePrice - (p.item.cost ?? 0)) * 100) / 100,
      ]),
    },
    {
      name: 'Otros repuestos',
      columns: [
        SKU,
        NAME,
        ROW,
        STOCK,
        PRICE,
        { header: 'Categoría correcta (a llenar)', width: 40 },
      ],
      rows: f.otherParts.map((p) => [...base(p), p.product.stock, p.product.basePrice, '']),
    },
    {
      name: 'Cascos sin tipo',
      columns: [
        SKU,
        NAME,
        ROW,
        { header: 'Talla detectada', width: 10 },
        { header: 'Colores detectados', width: 24 },
        { header: 'Tipo correcto (Cross, Pisteros, Modulares, Abiertos, Niños)', width: 30 },
      ],
      rows: f.helmetsWithoutType.map((p) => [
        ...base(p),
        p.product.size,
        p.product.colors.join(', '),
        '',
      ]),
    },
    {
      name: 'Clasificación completa',
      columns: [
        SKU,
        NAME,
        ROW,
        CATEGORY,
        STOCK,
        PRICE,
        { header: 'Talla', width: 8 },
        { header: 'Colores', width: 24 },
      ],
      rows: planned.map((p) => [
        ...base(p),
        pathText(p.product.categorySlug),
        p.product.stock,
        p.product.basePrice,
        p.product.size,
        p.product.colors.join(', '),
      ]),
    },
  ];
  if (run.load) sheets.splice(1, 0, ...loadSheets(run.load));
  if (rejected.length > 0) {
    sheets.push({
      name: 'No se pueden cargar',
      columns: [SKU, NAME, ROW, { header: 'Motivo', width: 40 }],
      rows: rejected.map((r) => [r.sku, r.name, r.row, r.problem]),
    });
  }
  return sheets;
}

/** Hojas de la comparación con la base: excluidos (para cargarlos después) y existentes actualizados. */
function loadSheets(load: LoadPlan): Sheet[] {
  return [
    {
      name: 'Excluidos de la carga',
      columns: [SKU, NAME, ROW, STOCK, PRICE, { header: 'Motivo', width: 34 }],
      rows: [
        ...load.excluded.map((p) => [
          ...base(p),
          p.product.stock,
          p.product.basePrice,
          'SKU repetido en el Excel',
        ]),
        ...load.conflicts.map((p) => [
          ...base(p),
          p.product.stock,
          p.product.basePrice,
          'SKU repetido en la base',
        ]),
      ],
    },
    {
      name: 'Existentes actualizados',
      columns: [
        SKU,
        { header: 'Nombre en el Excel', width: 60 },
        ROW,
        { header: 'Precio sin IVA antes (₡)', width: 14, format: 'decimal' },
        { header: 'Precio sin IVA después (₡)', width: 14, format: 'decimal' },
        { header: 'Stock antes', width: 11, format: 'decimal' },
        { header: 'Stock después', width: 11, format: 'decimal' },
      ],
      rows: load.updates.map((u) => [
        ...base(u.planned),
        u.before.basePrice,
        u.after.basePrice,
        u.before.stock,
        u.after.stock,
      ]),
    },
  ];
}
