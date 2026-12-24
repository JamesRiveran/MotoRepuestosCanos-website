import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSupabase } from '@/shared/supabase';
import { getProduct } from './get-product';
import { PRODUCT_PREFETCH_GLOBAL } from './product-prefetch';

vi.mock('@/shared/supabase', () => ({ getSupabase: vi.fn() }));

const ID = '3f1c2a4e-9b7d-4c1e-8a2b-1234567890ab';
const row = {
  id: ID,
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  price: '2475',
  tax_rate: '13.00',
  description: null,
  image_path: null,
  size: null,
  colors: null,
  product_categories: [{ categories: { slug: 'motor' } }, { categories: null }],
  product_tags: [{ tags: { name: 'NGK' } }, { tags: { name: 'CR7HSA' } }],
};
const detail = {
  id: ID,
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  price: 2475,
  taxRate: 13,
  description: null,
  imageUrl: null,
  size: null,
  colors: [],
  categorySlugs: ['motor'],
  tags: ['CR7HSA', 'NGK'],
};

const store = window as unknown as Record<string, unknown>;
const prefetch = (id: string, result: Promise<unknown>) => {
  result.catch(() => undefined);
  store[PRODUCT_PREFETCH_GLOBAL] = { id, row: result };
};

/** Cliente simulado: from().select().eq().eq().maybeSingle() */
function mockClient(result: { data: unknown; error: { message: string } | null }) {
  const query = {
    select: vi.fn((_columns: string) => query),
    eq: vi.fn(() => query),
    maybeSingle: vi.fn(async () => result),
  };
  const from = vi.fn(() => query);
  vi.mocked(getSupabase).mockResolvedValue({ from } as never);
  return { from, query };
}

describe('getProduct', () => {
  beforeEach(() => vi.mocked(getSupabase).mockReset());
  afterEach(() => {
    delete store[PRODUCT_PREFETCH_GLOBAL];
  });

  it('sin consulta adelantada consulta con el cliente, igual que antes', async () => {
    const { from, query } = mockClient({ data: row, error: null });
    await expect(getProduct(ID)).resolves.toEqual(detail);
    expect(from).toHaveBeenCalledWith('products');
    expect(query.select.mock.calls[0]?.[0]).not.toMatch(/stock/i);
    expect(query.eq).toHaveBeenCalledWith('id', ID);
    expect(query.eq).toHaveBeenCalledWith('is_active', true);
  });

  it('usa la consulta adelantada del mismo producto sin cargar el cliente', async () => {
    prefetch(ID, Promise.resolve(row));
    await expect(getProduct(ID)).resolves.toEqual(detail);
    expect(getSupabase).not.toHaveBeenCalled();
  });

  it('si la consulta adelantada dice que no está publicado, devuelve null', async () => {
    prefetch(ID, Promise.resolve(null));
    await expect(getProduct(ID)).resolves.toBeNull();
    expect(getSupabase).not.toHaveBeenCalled();
  });

  it('se usa una sola vez: la siguiente consulta va al cliente', async () => {
    prefetch(ID, Promise.resolve(row));
    await getProduct(ID);
    mockClient({ data: row, error: null });
    await getProduct(ID);
    expect(getSupabase).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['falló', () => Promise.reject(new Error('HTTP 500'))],
    ['trae otra forma', () => Promise.resolve({ id: ID, name: 'incompleto' })],
    ['es de otro producto', () => Promise.resolve({ ...row, id: 'otro' })],
  ])('respaldo: si la consulta adelantada %s, consulta con el cliente', async (_caso, result) => {
    prefetch(ID, result());
    mockClient({ data: row, error: null });
    await expect(getProduct(ID)).resolves.toEqual(detail);
    expect(getSupabase).toHaveBeenCalledTimes(1);
  });

  it('si la consulta adelantada no respondió a tiempo, falla sin esperar al cliente (el reintento lo usa)', async () => {
    prefetch(ID, Promise.reject(new DOMException('cancelada', 'AbortError')));
    mockClient({ data: row, error: null });
    await expect(getProduct(ID)).rejects.toThrow('no respondió a tiempo');
    expect(getSupabase).not.toHaveBeenCalled();
    // El reintento ya no tiene consulta adelantada: consulta con el cliente
    await expect(getProduct(ID)).resolves.toEqual(detail);
  });

  it('respaldo: una consulta adelantada de otra ficha no se usa', async () => {
    prefetch('00000000-0000-4000-8000-000000000000', Promise.resolve(row));
    mockClient({ data: null, error: null });
    await expect(getProduct(ID)).resolves.toBeNull();
    expect(getSupabase).toHaveBeenCalledTimes(1);
  });

  it('si el cliente falla, informa el error como antes', async () => {
    mockClient({ data: null, error: { message: 'sin conexión' } });
    await expect(getProduct(ID)).rejects.toThrow('No se pudo consultar el producto: sin conexión');
  });

  it('si la fila llega sin precio final, informa un error en vez de mostrar ₡0', async () => {
    mockClient({ data: { ...row, price: null }, error: null });
    await expect(getProduct(ID)).rejects.toThrow('datos incompletos');
  });
});
