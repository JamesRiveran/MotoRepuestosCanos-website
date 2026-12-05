import { useCallback, useState } from 'react';
import { useAdminCounters, useAdminProducts, useDuplicateSkus } from './useAdminProducts';
import { useAdminCategories } from './useCategoryFilter';
import { useListParams } from './useListParams';
import { useVisibility } from './useVisibility';
import type { AdminProduct } from '../model';

/** Estado del listado: filtros en la URL, consultas, selección y cambios de visibilidad. */
export function useProductsList() {
  const { params, update } = useListParams();
  const categories = useAdminCategories();
  const categoryIds = categories.idsFor(params.category);
  // Con una categoría elegida hay que esperar el árbol para saber sus subcategorías
  const ready = !params.category || !categories.isLoading;
  const list = useAdminProducts(params, categoryIds, ready);
  const counters = useAdminCounters();
  const duplicates = useDuplicateSkus();
  const visibility = useVisibility();

  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());

  const select = useCallback((ids: readonly string[], on: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
  }, []);
  const clearSelection = useCallback(() => setSelected(new Set()), []);

  const changeFilters = useCallback(
    (patch: Parameters<typeof update>[0]) => {
      clearSelection();
      update(patch);
    },
    [update, clearSelection],
  );

  const toggleOne = (product: AdminProduct, isActive: boolean) => {
    setBusyIds((prev) => new Set(prev).add(product.id));
    visibility.mutate(
      { ids: [product.id], isActive },
      {
        onSettled: () =>
          setBusyIds((prev) => {
            const next = new Set(prev);
            next.delete(product.id);
            return next;
          }),
      },
    );
  };

  const setSelectedVisibility = (isActive: boolean) =>
    visibility.mutate({ ids: [...selected], isActive }, { onSuccess: clearSelection });

  const setFilteredVisibility = (isActive: boolean, onSettled?: () => void) =>
    visibility.mutate({ filter: params, categoryIds, isActive }, { onSettled });

  return {
    params,
    changeFilters,
    goToPage: (page: number) => update({ page }),
    categories,
    list,
    counters,
    duplicates,
    selected,
    select,
    clearSelection,
    busyIds,
    bulkBusy: visibility.isPending && busyIds.size === 0,
    toggleOne,
    setSelectedVisibility,
    setFilteredVisibility,
  };
}
