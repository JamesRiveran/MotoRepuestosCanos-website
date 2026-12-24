import { useQuery } from '@tanstack/react-query';
import type { CatalogFacets } from '../model';
import { getFacets } from '../services';
import { catalogKeys } from './query-keys';

const NO_FACETS: CatalogFacets = { sizes: [], colors: [], tags: [] };

/** Valores de talla, color y marca o modelo para la categoría actual. */
export function useFacets(cat: string) {
  const query = useQuery({
    queryKey: catalogKeys.facets(cat),
    queryFn: () => getFacets(cat),
  });
  return {
    facets: query.data ?? NO_FACETS,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
