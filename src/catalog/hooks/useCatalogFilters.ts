import { useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { dialogAwareNavigation } from '@/shared/ui';
import { filtersToSearchParams, parseFilters, type CatalogFilters } from '../model';

/**
 * Filtros del catálogo leídos y escritos en la URL, para compartirla y usar «atrás».
 * Cada cambio crea una entrada en el historial (salvo `replace`) y no mueve el scroll:
 * quien cambia de página decide si sube a los resultados. Con el panel de filtros del móvil
 * abierto, el cambio reemplaza la entrada del panel: el «atrás» lo cierra y conserva los filtros.
 */
export function useCatalogFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: CatalogFilters, options?: { replace?: boolean }) =>
      setSearchParams(filtersToSearchParams(next), {
        replace: options?.replace,
        ...dialogAwareNavigation(state),
        preventScrollReset: true,
      }),
    [setSearchParams, state],
  );

  return { filters, setFilters };
}
