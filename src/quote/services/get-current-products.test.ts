import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getCurrentProducts } from './get-current-products';

const calls = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  in: vi.fn(),
  eq: vi.fn(),
  result: { data: [] as unknown[] | null, error: null as { message: string } | null },
}));

vi.mock('@/shared/supabase', () => {
  const builder = {
    select: (...args: unknown[]) => (calls.select(...args), builder),
    in: (...args: unknown[]) => (calls.in(...args), builder),
    eq: (...args: unknown[]) => (calls.eq(...args), Promise.resolve(calls.result)),
  };
  const client = { from: (...args: unknown[]) => (calls.from(...args), builder) };
  return { getSupabase: () => Promise.resolve(client) };
});

describe('getCurrentProducts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    calls.result = {
      data: [{ id: 'a', sku: '1', name: 'A', price: '2150', tax_rate: '0.00' }],
      error: null,
    };
  });

  it('consulta por id solo productos visibles, sin nada de stock (v2.4)', async () => {
    expect(await getCurrentProducts(['a', 'b'])).toEqual([
      { id: 'a', sku: '1', name: 'A', price: 2150, taxRate: 0 },
    ]);
    expect(calls.from).toHaveBeenCalledWith('products');
    expect(calls.select).toHaveBeenCalledWith('id, sku, name, price, tax_rate');
    expect(calls.in).toHaveBeenCalledWith('id', ['a', 'b']);
    expect(calls.eq).toHaveBeenCalledWith('is_active', true);
  });

  it('sin ids no consulta', async () => {
    expect(await getCurrentProducts([])).toEqual([]);
    expect(calls.from).not.toHaveBeenCalled();
  });

  it('un error de la base se propaga para no abrir WhatsApp con datos sin verificar', async () => {
    calls.result = { data: null, error: { message: 'sin red' } };
    await expect(getCurrentProducts(['a'])).rejects.toThrow('sin red');
  });
});
