import { screen, within } from '@testing-library/react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from './providers/AppProviders';
import { appRoutes } from './routes';

vi.mock('@/catalog/services', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getCategoryTree: vi.fn(async () => []),
  getFacets: vi.fn(async () => ({ sizes: [], colors: [], tags: [] })),
  searchProducts: vi.fn(async () => ({
    total: 1,
    items: [
      {
        id: '3f1c2a4e-9b7d-4c1e-8a2b-1234567890ab',
        sku: '10458',
        name: 'Bujía NGK CR7HSA',
        price: 2475,
        imageUrl: null,
        size: null,
        colors: [],
        createdAt: '2026-12-01T00:00:00Z',
      },
    ],
  })),
}));

describe('flujo del carrito en el sitio', () => {
  beforeEach(() => window.localStorage.clear());

  it('agregar desde el catálogo actualiza el contador del encabezado y llega al carrito', async () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/productos'] });
    render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    );

    // Se espera la tarjeta por su texto y el botón se busca después, sin plazo. Un `findByRole`
    // con nombre sondea toda la página calculando nombres accesibles, y la primera consulta por
    // rol de cada proceso cuesta 140–190 ms (jsdom arranca en frío); sumado al render de toda la
    // app, con la suite completa en paralelo pasaba del plazo de 1 s y la prueba fallaba a veces.
    await screen.findByText('Bujía NGK CR7HSA');
    const add = screen.getByRole('button', { name: 'Agregar Bujía NGK CR7HSA al carrito' });
    await userEvent.click(add);
    await userEvent.click(add);

    // La tarjeta también ofrece la consulta individual por WhatsApp (RF-17)
    expect(
      screen.getByRole('button', { name: 'Consultar Bujía NGK CR7HSA por WhatsApp' }),
    ).toBeInTheDocument();

    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: 'Carrito (2)' })).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: 'Ver carrito' })[0]!);
    expect(
      await screen.findByRole('heading', { name: 'Tu lista de repuestos' }),
    ).toBeInTheDocument();
    expect(screen.getByText('1 producto · 2 unidades')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Consultar disponibilidad' })).toBeEnabled();
  });
});
