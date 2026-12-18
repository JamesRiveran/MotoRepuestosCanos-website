import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { invalidateProductQueries } from './invalidate-products';

describe('invalidateProductQueries', () => {
  it('al guardar, publicar u ocultar refresca el panel y la caché pública de este navegador', async () => {
    const client = new QueryClient();
    const keys = [
      ['admin-products', 'list'],
      ['catalog', 'search', { page: 1 }],
      ['product-detail', 'p1'],
      ['otra'],
    ];
    keys.forEach((key) => client.setQueryData(key, {}));
    await invalidateProductQueries(client);
    const invalid = keys.map((key) => client.getQueryState(key)?.isInvalidated);
    expect(invalid).toEqual([true, true, true, false]);
  });
});
