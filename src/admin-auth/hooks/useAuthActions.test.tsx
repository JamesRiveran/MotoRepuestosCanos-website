import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useSignOut } from './useAuthActions';

vi.mock('../services', () => ({
  signOut: vi.fn(async () => undefined),
  signInWithPassword: vi.fn(),
  updatePassword: vi.fn(),
  requestPasswordReset: vi.fn(),
}));

describe('useSignOut', () => {
  it('borra de la memoria los datos del panel (con existencias) y conserva el catálogo público', async () => {
    const client = new QueryClient();
    client.setQueryData(['admin-products', 'list'], [{ id: 'p1', stock: 3 }]);
    client.setQueryData(['catalog', 'categories'], []);
    client.setQueryData(['product-detail', 'p1'], { id: 'p1' });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSignOut(), { wrapper });
    await act(() => result.current.mutateAsync());
    expect(client.getQueryData(['admin-products', 'list'])).toBeUndefined();
    expect(client.getQueryData(['catalog', 'categories'])).toEqual([]);
    expect(client.getQueryData(['product-detail', 'p1'])).toEqual({ id: 'p1' });
  });
});
