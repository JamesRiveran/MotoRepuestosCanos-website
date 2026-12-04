import { beforeEach, describe, expect, it, vi } from 'vitest';
import { searchProducts } from './search-products';

type Result = {
  data: unknown[] | null;
  count: number | null;
  error: { code: string; message: string } | null;
};

const calls = vi.hoisted(() => ({
  rpc: vi.fn(),
  select: vi.fn(),
  order: vi.fn(),
  range: vi.fn(),
  result: { data: [], count: 0, error: null } as Result,
}));

vi.mock('@/shared/supabase', () => {
  const builder = {
    select: (...args: unknown[]) => (calls.select(...args), builder),
    order: (...args: unknown[]) => (calls.order(...args), builder),
    range: (...args: unknown[]) => (calls.range(...args), Promise.resolve(calls.result)),
  };
  return {
    supabase: {
      rpc: (...args: unknown[]) => (calls.rpc(...args), builder),
      storage: {
        from: () => ({
          getPublicUrl: (path: string) => ({ data: { publicUrl: `https://cdn.test/${path}` } }),
        }),
      },
    },
  };
});

const row = {
  id: 'p1',
  sku: '10455',
  name: 'Bujía NGK BPR6ES',
  price: '2385',
  image_path: null,
  stock_status: 'agotado',
  size: null,
  colors: [],
  created_at: '2026-12-01T00:00:00Z',
};

describe('searchProducts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.result = { data: [row], count: 30, error: null };
  });

  it('envía los filtros a la RPC y omite los vacíos', async () => {
    await searchProducts({
      q: 'bateria',
      cat: '',
      tags: ['VINI'],
      sizes: [],
      sort: 'recientes',
      page: 1,
    });
    expect(calls.rpc).toHaveBeenCalledWith(
      'search_products',
      {
        q: 'bateria',
        category_slug: undefined,
        filter_sizes: undefined,
        filter_colors: undefined,
        filter_tags: ['VINI'],
      },
      { count: 'exact' },
    );
  });

  it('nunca pide la columna stock (el público no tiene permiso)', async () => {
    await searchProducts({ sort: 'recientes', page: 1 });
    const columns = String(calls.select.mock.calls[0]?.[0])
      .split(',')
      .map((c) => c.trim());
    expect(columns).toContain('stock_status');
    expect(columns).not.toContain('stock');
  });

  it('ordena con desempate por id y pide el rango de la página', async () => {
    await searchProducts({ sort: 'precio-asc', page: 2, pageSize: 24 });
    expect(calls.order.mock.calls).toEqual([
      ['price', { ascending: true }],
      ['id', { ascending: true }],
    ]);
    expect(calls.range).toHaveBeenCalledWith(24, 47);
  });

  it('convierte las filas: precio numérico, imagen genérica y estado de existencias', async () => {
    const page = await searchProducts({ sort: 'recientes', page: 1 });
    expect(page).toEqual({
      total: 30,
      items: [
        {
          id: 'p1',
          sku: '10455',
          name: 'Bujía NGK BPR6ES',
          price: 2385,
          imageUrl: null,
          stockStatus: 'agotado',
          size: null,
          colors: [],
          createdAt: '2026-12-01T00:00:00Z',
        },
      ],
    });
  });

  it('arma la URL pública de la foto', async () => {
    calls.result = { data: [{ ...row, image_path: 'p1/foto.webp' }], count: 1, error: null };
    const page = await searchProducts({ sort: 'recientes', page: 1 });
    expect(page.items[0]?.imageUrl).toBe('https://cdn.test/p1/foto.webp');
  });

  it('una página fuera de rango devuelve una lista vacía', async () => {
    calls.result = { data: null, count: 30, error: { code: 'PGRST103', message: 'range' } };
    await expect(searchProducts({ sort: 'recientes', page: 9 })).resolves.toEqual({
      items: [],
      total: 30,
    });
  });

  it('otros errores se informan', async () => {
    calls.result = { data: null, count: null, error: { code: '500', message: 'caído' } };
    await expect(searchProducts({ sort: 'recientes', page: 1 })).rejects.toThrow(
      'No se pudo consultar el catálogo',
    );
  });
});
