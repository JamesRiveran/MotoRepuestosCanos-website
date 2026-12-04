import { useEffect } from 'react';
import {
  activeFilters,
  catalogHeading,
  clearFilters,
  formatProductCount,
  hasActiveFilters,
  isWithinHelmets,
  toggleValue,
  totalPages,
  updateFilters,
  type MultiFilterKey,
  type SortOption,
} from '../model';
import { useCatalogFilters } from './useCatalogFilters';
import { useCatalogSearch } from './useCatalogSearch';
import { useCategoryContext } from './useCategoryTree';
import { useFacets } from './useFacets';

/** Orquesta la página /productos: filtros en la URL, categorías, facetas y resultados. */
export function useCatalogPage() {
  const { filters, setFilters } = useCatalogFilters();
  const { tree, path, categoryName } = useCategoryContext(filters.cat);
  const { facets } = useFacets(filters.cat);
  const search = useCatalogSearch(filters);

  const total = search.data?.total;
  const pageCount = totalPages(total ?? 0);

  // Una página fuera de rango (URL vieja o compartida) se corrige: a la última si se conoce el total;
  // si PostgREST no lo informa (rango no satisfacible), a la primera
  useEffect(() => {
    if (total !== undefined && !search.isPlaceholderData && filters.page > pageCount) {
      setFilters({ ...filters, page: pageCount }, { replace: true });
    }
  }, [total, pageCount, filters, setFilters, search.isPlaceholderData]);

  return {
    filters,
    tree,
    path,
    facets,
    heading: catalogHeading(filters.q, path.at(-1)?.name),
    countLabel: total === undefined ? null : formatProductCount(total),
    chips: activeFilters(filters, categoryName),
    canClear: hasActiveFilters(filters),
    showSizeAndColor: isWithinHelmets(path),
    pageCount,
    search,
    actions: {
      setFilters,
      search: (q: string) => setFilters(updateFilters(filters, { q })),
      sort: (sort: SortOption) => setFilters(updateFilters(filters, { sort })),
      toggle: (key: MultiFilterKey, value: string) => setFilters(toggleValue(filters, key, value)),
      clear: () => setFilters(clearFilters(filters)),
      goToPage: (page: number) => setFilters({ ...filters, page }),
    },
  };
}
