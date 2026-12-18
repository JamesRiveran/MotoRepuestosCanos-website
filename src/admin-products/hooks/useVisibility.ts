import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/shared/ui';
import { adminErrorMessage, type AdminListParams } from '../model';
import { listFilteredProductIds, setProductsVisibility } from '../services';
import { invalidateProductQueries } from './invalidate-products';

const done = (count: number, isActive: boolean) => {
  const noun = count === 1 ? 'producto' : 'productos';
  return `${count} ${noun} ${isActive ? (count === 1 ? 'publicado' : 'publicados') : count === 1 ? 'oculto' : 'ocultos'}.`;
};

/** Publica u oculta productos (RF-38): uno, los seleccionados o todos los del filtro. */
export function useVisibility() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: async (
      input:
        | { ids: readonly string[]; isActive: boolean }
        | { filter: AdminListParams; categoryIds: readonly string[] | null; isActive: boolean },
    ) => {
      const ids =
        'ids' in input ? input.ids : await listFilteredProductIds(input.filter, input.categoryIds);
      return { count: await setProductsVisibility(ids, input.isActive), isActive: input.isActive };
    },
    onSuccess: ({ count, isActive }) =>
      showToast({ message: done(count, isActive), tone: 'success', key: 'visibilidad' }),
    onError: (error) =>
      showToast({ message: adminErrorMessage(error), tone: 'error', key: 'visibilidad' }),
    onSettled: () => invalidateProductQueries(queryClient),
  });
}
