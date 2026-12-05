import { describe, expect, it } from 'vitest';
import { getSupabase } from './get-supabase';

describe('getSupabase', () => {
  it('crea un solo cliente y lo reutiliza', async () => {
    const [a, b] = await Promise.all([getSupabase(), getSupabase()]);
    expect(a).toBe(b);
    expect(await getSupabase()).toBe(a);
  });
});
