/**
 * Plan de carga: qué producto sale de cada artículo del inventario (plan de desarrollo, fase 8, tarea 2).
 * Todo entra oculto, sin imagen, sin descripción y sin etiquetas automáticas; talla y colores solo en cascos.
 */
import { classify } from './classify.ts';
import { extractColors, extractSize } from './helmets.ts';
import type { InventoryItem } from './inventory.ts';
import { cleanName, normalizeText } from './normalize.ts';

export const VAT_FACTOR = 1.13;

export type ProductToImport = {
  sku: string;
  name: string;
  /** Colones con IVA incluido, sin decimales (requerimientos v2.6: precio de venta 1 × 1,13). */
  price: number;
  /** Tal cual el inventario (decimal o negativo), con 3 decimales como la columna `numeric(12,3)`. */
  stock: number;
  categorySlug: string;
  size: string | null;
  colors: string[];
  isActive: false;
};

export type PlannedItem = { item: InventoryItem; product: ProductToImport };

export const finalPrice = (salePrice: number) => Math.round(salePrice * VAT_FACTOR);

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
    price: finalPrice(item.salePrice),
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
