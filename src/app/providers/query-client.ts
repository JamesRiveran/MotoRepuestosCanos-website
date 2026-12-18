import { defaultShouldDehydrateQuery, QueryClient } from '@tanstack/react-query';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client';
import {
  ADMIN_STALE_TIME,
  isPublicQueryKey,
  PERSISTED_MAX_AGE,
  PUBLIC_CACHE_STORAGE_KEY,
  PUBLIC_STALE_TIME,
  queryRoots,
} from '@/shared/config';

export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
  // Requerimientos v2.13: el catálogo y la ficha se reutilizan 15 minutos (y se guardan entre
  // recargas, ver publicPersistOptions); el panel, 15 minutos solo en memoria.
  const publicDefaults = { staleTime: PUBLIC_STALE_TIME, gcTime: PERSISTED_MAX_AGE };
  client.setQueryDefaults([queryRoots.catalog], publicDefaults);
  client.setQueryDefaults([queryRoots.productDetail], publicDefaults);
  client.setQueryDefaults([queryRoots.adminProducts], { staleTime: ADMIN_STALE_TIME });
  return client;
}

/** localStorage, o undefined si el navegador no lo permite (modo privado estricto). */
function safeLocalStorage(): Storage | undefined {
  try {
    const storage = window.localStorage;
    storage.getItem(PUBLIC_CACHE_STORAGE_KEY);
    return storage;
  } catch {
    return undefined;
  }
}

/**
 * Persistencia de la caché pública en localStorage: solo consultas del catálogo y de la ficha que
 * terminaron bien (nunca las del panel, que traen existencias). `buster` es la versión de la
 * compilación: cada publicación del sitio empieza con la caché vacía.
 */
export function publicPersistOptions(
  storage: Storage | undefined = safeLocalStorage(),
  buster: string = __BUILD_ID__,
): Omit<PersistQueryClientOptions, 'queryClient'> {
  return {
    persister: createSyncStoragePersister({
      storage,
      key: PUBLIC_CACHE_STORAGE_KEY,
      throttleTime: 1000,
    }),
    maxAge: PERSISTED_MAX_AGE,
    buster,
    dehydrateOptions: {
      shouldDehydrateQuery: (query) =>
        defaultShouldDehydrateQuery(query) && isPublicQueryKey(query.queryKey),
    },
  };
}
