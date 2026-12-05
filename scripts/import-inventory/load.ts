/**
 * Qué hace la carga con cada artículo frente a lo que ya está en la base (requerimientos v2.7,
 * sección 21, puntos 11 y 16):
 * - SKU repetido en el Excel → se excluye (se agrega cuando el cliente entregue los códigos nuevos).
 * - SKU que ya existe una sola vez en la base → solo se actualizan precio y stock; nunca la visibilidad,
 *   el nombre, las categorías, las etiquetas ni la foto.
 * - SKU repetido en la base → no se toca y se lista para revisión.
 * - El resto → producto nuevo, oculto.
 */
import type { PlannedItem, ProductToImport } from './plan.ts';

export type ExistingProduct = { id: string; sku: string; price: number; stock: number };

export type Insert = { id: string; planned: PlannedItem };
export type Update = {
  id: string;
  planned: PlannedItem;
  before: { price: number; stock: number };
  after: { price: number; stock: number };
};

export type LoadPlan = {
  inserts: Insert[];
  /** Productos existentes reconocidos por SKU (con o sin cambios de precio o stock). */
  updates: Update[];
  /** Filas del Excel con SKU repetido en el archivo. */
  excluded: PlannedItem[];
  /** Filas cuyo SKU está repetido en la base: no se actualizan. */
  conflicts: PlannedItem[];
};

export const hasChanges = (u: Update) =>
  u.before.price !== u.after.price || u.before.stock !== u.after.stock;

/** `newId` se inyecta para poder probar; en la carga real es `crypto.randomUUID`. */
export function buildLoadPlan(
  planned: readonly PlannedItem[],
  existing: readonly ExistingProduct[],
  newId: () => string,
): LoadPlan {
  const inFile = new Map<string, number>();
  for (const p of planned) inFile.set(p.product.sku, (inFile.get(p.product.sku) ?? 0) + 1);
  const inBase = new Map<string, ExistingProduct[]>();
  for (const e of existing) inBase.set(e.sku, [...(inBase.get(e.sku) ?? []), e]);

  const plan: LoadPlan = { inserts: [], updates: [], excluded: [], conflicts: [] };
  for (const p of planned) {
    const matches = inBase.get(p.product.sku) ?? [];
    if ((inFile.get(p.product.sku) ?? 0) > 1) plan.excluded.push(p);
    else if (matches.length > 1) plan.conflicts.push(p);
    else if (matches.length === 1) {
      const current = matches[0]!;
      plan.updates.push({
        id: current.id,
        planned: p,
        before: { price: current.price, stock: current.stock },
        after: { price: p.product.price, stock: p.product.stock },
      });
    } else plan.inserts.push({ id: newId(), planned: p });
  }
  return plan;
}

/** Fila para `products` (las columnas que no se envían quedan vacías; `is_active` va explícito). */
export function toProductRow(id: string, product: ProductToImport) {
  return {
    id,
    sku: product.sku,
    name: product.name,
    price: product.price,
    stock: product.stock,
    is_active: product.isActive,
    size: product.size,
    colors: product.colors,
  };
}
