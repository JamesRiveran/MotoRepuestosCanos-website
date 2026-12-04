import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { QUICK_SEARCH_MIN_LENGTH } from '../model';
import { searchProducts, type SearchProductsParams } from '../services';
import { catalogKeys } from './query-keys';
import { useDebouncedValue } from './useDebouncedValue';

const QUICK_SEARCH_LIMIT = 6;

/**
 * Resultados inmediatos de la lupa del encabezado (RF-46), con retardo de escritura.
 * `pending` indica que el texto escrito aún no se ha consultado.
 */
export function useQuickSearch(term: string, cat: string) {
  const trimmed = term.trim();
  const debounced = useDebouncedValue(trimmed, 300);
  const enabled = debounced.length >= QUICK_SEARCH_MIN_LENGTH;

  const params: SearchProductsParams = {
    q: debounced,
    cat,
    sort: 'nombre',
    page: 1,
    pageSize: QUICK_SEARCH_LIMIT,
  };

  const query = useQuery({
    queryKey: catalogKeys.search(params),
    queryFn: () => searchProducts(params),
    enabled,
    placeholderData: keepPreviousData,
  });

  return {
    pending: trimmed !== debounced,
    items: enabled ? (query.data?.items ?? []) : [],
    total: enabled ? (query.data?.total ?? 0) : 0,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
