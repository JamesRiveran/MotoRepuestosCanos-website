import { useEffect } from 'react';
import { useSkeletonVisibility } from '@/shared/ui';
import { backTo, HOME_BACK, useBackFallback } from '@/shared/layout';
import {
  activeFilters,
  applicableFilters,
  catalogBackDestination,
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
  const { filters: urlFilters, setFilters } = useCatalogFilters();
  const categories = useCategoryContext(urlFilters.cat);
  const { tree, path, categoryName } = categories;
  const withinHelmets = isWithinHelmets(path);
  // Desde aquí todo usa los filtros aplicables: talla y color solo dentro de Cascos
  const filters = applicableFilters(urlFilters, withinHelmets);
  const facetsQuery = useFacets(filters.cat);
  const { facets, isLoading: facetsLoading } = facetsQuery;
  // Si la URL trae talla o color, se espera a conocer la categoría para saber si aplican
  const waitForCategory =
    categories.isLoading && (urlFilters.sizes.length > 0 || urlFilters.colors.length > 0);
  const search = useCatalogSearch(filters, { enabled: !waitForCategory });

  const total = search.data?.total;
  // Estados de carga (v2.24): cada zona con su skeleton, que no se ve en cargas de menos de 200 ms
  const loading = {
    tree: useSkeletonVisibility(categories.isPending),
    facets: useSkeletonVisibility(facetsLoading),
    count: useSkeletonVisibility(search.isPending),
  };
  const pageCount = totalPages(total ?? 0);

  // Una página fuera de rango (URL vieja o compartida) se corrige: a la última si se conoce el total;
  // si PostgREST no lo informa (rango no satisfacible), a la primera
  useEffect(() => {
    if (total !== undefined && !search.isPlaceholderData && filters.page > pageCount) {
      setFilters({ ...filters, page: pageCount }, { replace: true });
    }
  }, [total, pageCount, filters, setFilters, search.isPlaceholderData]);

  // «Volver» de quien entró directo (RF-52): un nivel más arriba. Con una categoría en la URL, el
  // nivel de arriba se sabe cuando llega el árbol: mientras tanto el botón guarda su lugar
  const back = catalogBackDestination(filters, path);
  useBackFallback(
    categories.isPending && filters.cat !== ''
      ? 'pending'
      : back
        ? backTo(back.name, back.to)
        : HOME_BACK,
  );

  return {
    filters,
    tree,
    path,
    facets,
    loading,
    heading: catalogHeading(filters.q, path.at(-1)?.name),
    countLabel: total === undefined ? null : formatProductCount(total),
    chips: activeFilters(filters, categoryName),
    canClear: hasActiveFilters(filters),
    showSizeAndColor: withinHelmets,
    pageCount,
    search,
    actions: {
      setFilters,
      search: (q: string) => setFilters(updateFilters(filters, { q })),
      sort: (sort: SortOption) => setFilters(updateFilters(filters, { sort })),
      toggle: (key: MultiFilterKey, value: string) => setFilters(toggleValue(filters, key, value)),
      clear: () => setFilters(clearFilters(filters)),
      goToPage: (page: number) => setFilters({ ...filters, page }),
      // «Reintentar» del listado (AV3): también lo demás que falló, así las categorías y los
      // filtros no se quedan vacíos cuando vuelve la conexión
      retry: () => {
        void search.refetch();
        if (categories.isError) void categories.refetch();
        if (facetsQuery.isError) void facetsQuery.refetch();
      },
    },
  };
}
