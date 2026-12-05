import { PRODUCT_PREFETCH_GLOBAL, type ProductPrefetch } from './product-prefetch';

/**
 * Toma la consulta adelantada de index.html si es del mismo producto. Se usa una sola vez: al
 * volver a la ficha (o abrir otra) se consulta de nuevo con el cliente de Supabase.
 */
export function takePrefetchedProduct(id: string): Promise<unknown> | null {
  const store = window as unknown as Record<string, ProductPrefetch | undefined>;
  const prefetch = store[PRODUCT_PREFETCH_GLOBAL];
  if (!prefetch) return null;
  delete store[PRODUCT_PREFETCH_GLOBAL];
  return prefetch.id === id ? prefetch.row : null;
}
