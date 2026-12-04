import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { CatalogFilters } from '../model';
import { searchProducts, type SearchProductsParams } from '../services';
import { catalogKeys } from './query-keys';

export function toSearchParams(filters: CatalogFilters): SearchProductsParams {
  return {
    q: filters.q,
    cat: filters.cat,
    sizes: filters.sizes,
    colors: filters.colors,
    tags: filters.tags,
    sort: filters.sort,
    page: filters.page,
  };
}

/**
 * Resultados del catálogo para los filtros actuales.
 * Mientras llega la página siguiente se conservan los resultados anteriores (sin parpadeo).
 */
export function useCatalogSearch(filters: CatalogFilters) {
  const params = toSearchParams(filters);
  return useQuery({
    queryKey: catalogKeys.search(params),
    queryFn: () => searchProducts(params),
    placeholderData: keepPreviousData,
  });
}
