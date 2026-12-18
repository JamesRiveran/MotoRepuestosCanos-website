import { persistQueryClientSave } from '@tanstack/react-query-persist-client';
import { describe, expect, it } from 'vitest';
import { PUBLIC_CACHE_STORAGE_KEY } from '@/shared/config';
import { createQueryClient, publicPersistOptions } from './query-client';

const MINUTE = 60_000;

/** localStorage en memoria (las pruebas no tocan el del entorno). */
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  };
}

describe('caché de consultas (requerimientos v2.13)', () => {
  it('catálogo y ficha: 15 minutos frescos; panel: 15 minutos solo en memoria', () => {
    const client = createQueryClient();
    expect(client.defaultQueryOptions({ queryKey: ['catalog', 'search', {}] }).staleTime).toBe(
      15 * MINUTE,
    );
    expect(client.defaultQueryOptions({ queryKey: ['product-detail', 'x'] }).staleTime).toBe(
      15 * MINUTE,
    );
    expect(client.defaultQueryOptions({ queryKey: ['product-detail', 'x'] }).gcTime).toBe(
      30 * MINUTE,
    );
    expect(client.defaultQueryOptions({ queryKey: ['admin-products', 'list'] }).staleTime).toBe(
      15 * MINUTE,
    );
    expect(client.defaultQueryOptions({ queryKey: ['otra'] }).staleTime).toBe(MINUTE);
  });

  it('guarda en el navegador solo las consultas públicas: nunca las del panel ni el stock', async () => {
    const client = createQueryClient();
    client.setQueryData(['catalog', 'search', { page: 1 }], { items: [{ id: 'p1', price: 1000 }] });
    client.setQueryData(['product-detail', 'p1'], { id: 'p1', name: 'Bujía', price: 1000 });
    client.setQueryData(['admin-products', 'list'], [{ id: 'p1', stock: 7, stockStatus: 'ok' }]);
    client.setQueryData(['admin-products', 'product', 'p1'], { id: 'p1', stock: 7 });

    const storage = memoryStorage();
    const options = publicPersistOptions(storage, 'build-1');
    await persistQueryClientSave({ queryClient: client, ...options });
    // El guardado se agrupa (throttle): se espera a que escriba
    await new Promise((resolve) => setTimeout(resolve, 1100));

    const saved = storage.getItem(PUBLIC_CACHE_STORAGE_KEY);
    expect(saved).not.toBeNull();
    const parsed = JSON.parse(saved!) as {
      buster: string;
      clientState: { queries: { queryKey: unknown[] }[] };
    };
    expect(parsed.buster).toBe('build-1');
    expect(parsed.clientState.queries.map((q) => q.queryKey[0]).sort()).toEqual([
      'catalog',
      'product-detail',
    ]);
    expect(saved).not.toMatch(/stock/i);
  });

  it('una consulta pública con error no se guarda', () => {
    const options = publicPersistOptions(memoryStorage(), 'b');
    const should = options.dehydrateOptions!.shouldDehydrateQuery!;
    const query = (key: unknown[], status: 'success' | 'error') =>
      ({ queryKey: key, state: { status } }) as unknown as Parameters<typeof should>[0];
    expect(should(query(['catalog', 'categories'], 'success'))).toBe(true);
    expect(should(query(['catalog', 'categories'], 'error'))).toBe(false);
    expect(should(query(['admin-products', 'counters'], 'success'))).toBe(false);
  });

  it('sin localStorage (modo privado estricto) no falla', async () => {
    const client = createQueryClient();
    client.setQueryData(['catalog', 'categories'], []);
    const options = publicPersistOptions(undefined, 'b');
    await expect(persistQueryClientSave({ queryClient: client, ...options })).resolves.toBe(
      undefined,
    );
  });
});
