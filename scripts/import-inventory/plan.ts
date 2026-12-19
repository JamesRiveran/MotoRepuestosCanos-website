/**
 * Plan de carga: qué producto sale de cada artículo del inventario (plan de desarrollo, fase 8, tarea 2).
 * Todo entra oculto, sin imagen, sin descripción y sin etiquetas automáticas; talla y colores solo en cascos.
 */
import { classify } from './classify.ts';
import { extractColors, extractSize } from './helmets.ts';
import type { InventoryItem } from './inventory.ts';
import { cleanName, normalizeText } from './normalize.ts';

/** Tarifa de IVA de los productos nuevos (v2.15). Los existentes conservan la suya. */
export const DEFAULT_TAX_RATE = 13;

export type ProductToImport = {
  sku: string;
  name: string;
  /**
   * Precio sin IVA = «Precio Venta 1» del Excel, con 4 decimales como la columna `base_price`
   * (requerimientos v2.15). El precio final lo calcula la base con la tarifa del producto.
   */
  basePrice: number;
  /** Tal cual el inventario (decimal o negativo), con 3 decimales como la columna `numeric(12,3)`. */
  stock: number;
  categorySlug: string;
  size: string | null;
  colors: string[];
  isActive: false;
};

export type PlannedItem = { item: InventoryItem; product: ProductToImport };

export const roundBasePrice = (salePrice: number) => Math.round(salePrice * 10_000) / 10_000;

export const roundStock = (stock: number) => Math.round(stock * 1000) / 1000;

export const isHelmetCategory = (slug: string) =>
  slug === 'cascos' || (slug.startsWith('cascos--') && slug !== 'cascos--visores-y-accesorios');

export function planProduct(item: InventoryItem): ProductToImport {
  const categorySlug = classify(item.name);
  const helmet = isHelmetCategory(categorySlug);
  const text = normalizeText(item.name);
  return {
    sku: item.sku,
    name: cleanName(item.name),
    basePrice: roundBasePrice(item.salePrice),
    stock: roundStock(item.stock),
    categorySlug,
    size: helmet ? extractSize(text) : null,
    colors: helmet ? extractColors(text) : [],
    isActive: false,
  };
}

export function planImport(items: readonly InventoryItem[]): PlannedItem[] {
  return items.map((item) => ({ item, product: planProduct(item) }));
}
