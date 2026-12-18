import { queryRoots } from '@/shared/config';
import type { SearchProductsParams } from '../services';

/** Claves de caché del catálogo (TanStack Query). Se guardan en el navegador (consultas públicas). */
export const catalogKeys = {
  all: [queryRoots.catalog] as const,
  categories: () => [...catalogKeys.all, 'categories'] as const,
  facets: (cat: string) => [...catalogKeys.all, 'facets', cat] as const,
  search: (params: SearchProductsParams) => [...catalogKeys.all, 'search', params] as const,
};
