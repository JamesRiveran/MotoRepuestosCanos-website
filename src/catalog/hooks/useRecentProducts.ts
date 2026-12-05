import { useQuery } from '@tanstack/react-query';
import { searchProducts, type SearchProductsParams } from '../services';
import { catalogKeys } from './query-keys';

/** Productos visibles más recientes (RF-49: «Recién agregados» del inicio). */
export function useRecentProducts(limit = 4) {
  const params: SearchProductsParams = { sort: 'recientes', page: 1, pageSize: limit };
  return useQuery({
    queryKey: catalogKeys.search(params),
    queryFn: () => searchProducts(params),
    select: (page) => page.items,
  });
}
