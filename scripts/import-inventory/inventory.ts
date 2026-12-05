/**
 * Filas del Excel → artículos del inventario. Las columnas se leen por nombre y las desconocidas se
 * ignoran (el archivo de 2026-12-04 trae «Cantidad Minima» y «Limite Descuento», que no se usan).
 */
import type { Cell } from './xlsx.ts';

export type InventoryItem = {
  /** Número de fila en Excel (la 1 es el encabezado), para ubicar el artículo en el archivo. */
  row: number;
  sku: string;
  name: string;
  stock: number;
  /** «Precio Venta 1»: sin IVA. */
  salePrice: number;
  /** «Precio Costo»: interno, solo para el reporte; nunca se carga en la base. */
  cost: number | null;
};

export const COLUMNS = {
  sku: 'Codigo Articulo',
  name: 'Nombre',
  stock: 'Cantidad Actual',
  salePrice: 'Precio Venta 1',
  cost: 'Precio Costo',
} as const;

const REQUIRED = [COLUMNS.sku, COLUMNS.name, COLUMNS.stock, COLUMNS.salePrice];

export type RowProblem = { row: number; sku: string; name: string; problem: string };

export type ParsedInventory = { items: InventoryItem[]; rejected: RowProblem[] };

const asText = (value: Cell) => (value === null ? '' : String(value).trim());

function asNumber(value: Cell): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const text = asText(value).replace(',', '.');
  return text !== '' && Number.isFinite(Number(text)) ? Number(text) : null;
}

/** Valida el encabezado y convierte cada fila; las que no se pueden cargar van a `rejected`. */
export function parseInventory(rows: Cell[][]): ParsedInventory {
  const header = (rows[0] ?? []).map(asText);
  const missing = REQUIRED.filter((name) => !header.includes(name));
  if (missing.length > 0) {
    throw new Error(
      `Faltan columnas en el Excel: ${missing.join(', ')}. Encontradas: ${header.join(', ')}`,
    );
  }
  const at = (row: Cell[], column: string) => row[header.indexOf(column)] ?? null;

  const items: InventoryItem[] = [];
  const rejected: RowProblem[] = [];
  rows.slice(1).forEach((row, index) => {
    const rowNumber = index + 2;
    if (row.every((cell) => asText(cell) === '')) return;
    const sku = asText(at(row, COLUMNS.sku));
    const name = asText(at(row, COLUMNS.name));
    const stock = asNumber(at(row, COLUMNS.stock));
    const salePrice = asNumber(at(row, COLUMNS.salePrice));
    const reject = (problem: string) => rejected.push({ row: rowNumber, sku, name, problem });
    if (!sku) return reject('Sin código de artículo');
    if (!name) return reject('Sin nombre');
    if (stock === null) return reject('Cantidad actual no numérica');
    if (salePrice === null || salePrice <= 0) return reject('Precio de venta 1 vacío o en cero');
    items.push({
      row: rowNumber,
      sku,
      name,
      stock,
      salePrice,
      cost: asNumber(at(row, COLUMNS.cost)),
    });
  });
  return { items, rejected };
}
