import type { SearchProductsParams } from '../services';

/** Claves de caché del catálogo (TanStack Query). */
export const catalogKeys = {
  all: ['catalog'] as const,
  categories: () => [...catalogKeys.all, 'categories'] as const,
  facets: (cat: string) => [...catalogKeys.all, 'facets', cat] as const,
  search: (params: SearchProductsParams) => [...catalogKeys.all, 'search', params] as const,
};
