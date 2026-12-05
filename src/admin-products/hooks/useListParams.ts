import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parseListParams, toSearchParams, type AdminListParams } from '../model';

/** Filtros del listado guardados en la URL (se pueden compartir y sobreviven a recargar). */
export function useListParams() {
  const [search, setSearch] = useSearchParams();
  const params = useMemo(() => parseListParams(search), [search]);

  /** Cambiar un filtro vuelve a la página 1; cambiar solo la página la conserva. */
  const update = useCallback(
    (patch: Partial<AdminListParams>) => {
      const next = { ...params, ...patch, page: patch.page ?? 1 };
      setSearch(toSearchParams(next), { replace: patch.page === undefined });
    },
    [params, setSearch],
  );

  return { params, update };
}
