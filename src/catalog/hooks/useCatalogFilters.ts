import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { filtersToSearchParams, parseFilters, type CatalogFilters } from '../model';

/**
 * Filtros del catálogo leídos y escritos en la URL, para compartirla y usar «atrás».
 * Cada cambio crea una entrada en el historial (salvo `replace`) y no mueve el scroll:
 * quien cambia de página decide si sube a los resultados.
 */
export function useCatalogFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);

  const setFilters = useCallback(
    (next: CatalogFilters, options?: { replace?: boolean }) =>
      setSearchParams(filtersToSearchParams(next), {
        replace: options?.replace,
        preventScrollReset: true,
      }),
    [setSearchParams],
  );

  return { filters, setFilters };
}
