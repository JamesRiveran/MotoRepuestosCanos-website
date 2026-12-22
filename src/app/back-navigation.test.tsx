import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppProviders } from './providers/AppProviders';
import { appRoutes } from './routes';

const PRODUCT_ID = '3f1c2a4e-9b7d-4c1e-8a2b-1234567890ab';
const category = (id: string, name: string, parentId: string | null, children = []) => ({
  id,
  slug: id,
  name,
  parentId,
  sortOrder: 0,
  children,
});

vi.mock('@/catalog/services', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getCategoryTree: vi.fn(async () => [
    {
      ...category('motor', 'Motor', null),
      children: [
        {
          ...category('encendido', 'Encendido', 'motor'),
          children: [category('bujias', 'Bujías', 'encendido')],
        },
      ],
    },
  ]),
  getFacets: vi.fn(async () => ({ sizes: [], colors: [], tags: [] })),
  searchProducts: vi.fn(async () => ({ total: 0, items: [] })),
}));

vi.mock('@/product-detail/services', () => ({
  getProduct: vi.fn(async () => ({
    id: PRODUCT_ID,
    sku: '10458',
    name: 'Bujía NGK CR7HSA',
    price: 2475,
    taxRate: 13,
    description: null,
    imageUrl: null,
    size: null,
    colors: [],
    categorySlugs: ['bujias'],
    tags: [],
  })),
}));

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

/** El botón va al inicio del contenido, debajo del encabezado (RF-52). */
const backIn = async () => {
  const main = await screen.findByRole('main');
  return within(main);
};

describe('botón «Volver» al entrar directo (RF-52)', () => {
  it.each([
    ['/carrito', 'Volver a Productos', '/productos'],
    ['/nosotros', 'Volver al inicio', '/'],
    ['/contacto', 'Volver al inicio', '/'],
    ['/no-existe', 'Volver al inicio', '/'],
    ['/productos', 'Volver al inicio', '/'],
    ['/productos?q=bujia', 'Volver a Productos', '/productos'],
    ['/productos?cat=motor', 'Volver a Productos', '/productos'],
    ['/productos?cat=encendido', 'Volver a Motor', '/productos?cat=motor'],
    ['/productos?cat=bujias&marca=ngk', 'Volver a Encendido', '/productos?cat=encendido'],
    [`/productos/${PRODUCT_ID}`, 'Volver a Bujías', '/productos?cat=bujias'],
  ])('%s → «%s»', async (path, name, href) => {
    renderAt(path);
    const main = await backIn();
    expect(await main.findByRole('link', { name })).toHaveAttribute('href', href);
  });

  it('el inicio no tiene botón «Volver»', async () => {
    renderAt('/');
    const main = await backIn();
    await main.findByRole('heading', { level: 1 });
    expect(main.queryByRole('link', { name: /^Volver/ })).not.toBeInTheDocument();
  });

  it('recuperar la contraseña del panel vuelve al ingreso', async () => {
    renderAt('/admin/recuperar-clave');
    expect(await screen.findByRole('link', { name: 'Volver al ingreso' })).toHaveAttribute(
      'href',
      '/admin/login',
    );
  });
});
