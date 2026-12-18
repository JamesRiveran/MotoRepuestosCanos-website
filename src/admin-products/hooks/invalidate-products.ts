import type { QueryClient } from '@tanstack/react-query';
import { PUBLIC_QUERY_ROOTS } from '@/shared/config';
import { adminKeys } from './query-keys';

/**
 * Tras guardar, publicar, ocultar o eliminar: refresca el panel y la caché pública de este
 * navegador (catálogo y fichas). Otros visitantes la refrescan sola en 15 minutos (v2.13).
 */
export function invalidateProductQueries(queryClient: QueryClient): Promise<unknown> {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: adminKeys.all }),
    ...PUBLIC_QUERY_ROOTS.map((root) => queryClient.invalidateQueries({ queryKey: [root] })),
  ]);
}
