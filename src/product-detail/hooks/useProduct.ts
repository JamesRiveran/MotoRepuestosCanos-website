import { useQuery } from '@tanstack/react-query';
import { queryRoots } from '@/shared/config';
import { isProductId } from '../model';
import { getProduct } from '../services';

export const productKeys = {
  detail: (id: string) => [queryRoots.productDetail, id] as const,
};

/** Ficha del producto. Un id mal formado no se consulta y se trata como «no disponible». */
export function useProduct(id: string | undefined) {
  const validId = isProductId(id) ? id : '';
  return useQuery({
    queryKey: productKeys.detail(validId),
    queryFn: () => getProduct(validId),
    enabled: validId !== '',
  });
}
