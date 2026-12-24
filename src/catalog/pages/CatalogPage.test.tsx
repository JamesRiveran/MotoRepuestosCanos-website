import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { buildCategoryTree, type CatalogProduct } from '../model';
import { getCategoryTree, getFacets, searchProducts } from '../services';
import { CatalogPage } from './CatalogPage';

vi.mock('../services', () => ({
  searchProducts: vi.fn(),
  getCategoryTree: vi.fn(),
  getFacets: vi.fn(),
}));

const product = (overrides: Partial<CatalogProduct>): CatalogProduct => ({
  id: 'p1',
  sku: '21461',
  name: 'Batería de gel YTX4L-BS HYT',
  price: 10975,
  taxRate: 13,
  imageUrl: null,
  size: null,
  colors: [],
  createdAt: '2026-12-01T00:00:00Z',
  ...overrides,
});

const tree = buildCategoryTree([
  { id: 'motor', slug: 'motor', name: 'Motor', parentId: null, sortOrder: 1 },
  { id: 'cascos', slug: 'cascos', name: 'Cascos', parentId: null, sortOrder: 4 },
  { id: 'pisteros', slug: 'cascos--pisteros', name: 'Pisteros', parentId: 'cascos', sortOrder: 2 },
]);

const location = () => screen.getByTestId('location').textContent;
const renderAt = (route: string) =>
  renderWithProviders(<CatalogPage />, { route, path: '/productos' });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCategoryTree).mockResolvedValue(tree);
  vi.mocked(getFacets).mockResolvedValue({
    sizes: ['M', 'S'],
    colors: ['Negro'],
    tags: ['VINI', 'NGK'],
  });
  vi.mocked(searchProducts).mockResolvedValue({
    total: 3,
    items: [
      product({}),
      product({
        id: 'p2',
        sku: '10455',
        name: 'Bujía NGK BPR6ES',
        price: 2385,
        taxRate: 13,
      }),
      product({ id: 'p3', sku: '99', name: 'Kit negativo', taxRate: 0 }),
    ],
  });
});

describe('CatalogPage', () => {
  it('muestra los productos con precio en colones y sin nada de stock', async () => {
    renderAt('/productos');
    expect(
      await screen.findByRole('link', { name: 'Batería de gel YTX4L-BS HYT' }),
    ).toHaveAttribute('href', '/productos/p1');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Todos los productos' }),
    ).toBeInTheDocument();
    expect(screen.getByText('3 productos')).toBeInTheDocument();
    expect(screen.getAllByText('₡10.975')).toHaveLength(2);
    expect(screen.getByText('₡2.385')).toBeInTheDocument();
    expect(screen.queryByText(/existencias|agotado|disponib/i)).not.toBeInTheDocument();
    expect(screen.getAllByText('Foto próximamente')).toHaveLength(3);
  });

  it('las tarjetas muestran solo el precio, sin nota de IVA ni «Exento» (v2.21)', async () => {
    renderAt('/productos');
    await screen.findByRole('link', { name: 'Kit negativo' });
    expect(screen.queryByText(/exento/i)).not.toBeInTheDocument();
    expect(screen.queryByText('IVA incluido')).not.toBeInTheDocument();
  });

  it('lee los filtros de la URL y los envía a la búsqueda', async () => {
    renderAt('/productos?q=bateria&cat=motor&orden=precio-asc&marca=VINI&pagina=1');
    await screen.findByRole('heading', { level: 1, name: 'Resultados para «bateria»' });
    expect(searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({
        q: 'bateria',
        cat: 'motor',
        sort: 'precio-asc',
        tags: ['VINI'],
        page: 1,
      }),
    );
    const chips = await screen.findAllByRole('button', { name: /Quitar filtro/ });
    expect(chips.map((chip) => chip.textContent)).toEqual(['«bateria»', 'Motor', 'VINI']);
  });

  it('buscar, ordenar y marcar una marca actualizan la URL y vuelven a la página 1', async () => {
    const user = userEvent.setup();
    renderAt('/productos?pagina=2');
    await screen.findByText('3 productos');

    await user.type(
      screen.getByRole('searchbox', { name: 'Buscar en el catálogo' }),
      'bujia{Enter}',
    );
    expect(location()).toBe('/productos?q=bujia');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Ordenar' }), 'precio-desc');
    expect(location()).toBe('/productos?q=bujia&orden=precio-desc');

    const sidebar = screen.getByRole('complementary', { name: 'Filtros' });
    await user.click(await within(sidebar).findByRole('checkbox', { name: 'NGK' }));
    expect(location()).toBe('/productos?q=bujia&orden=precio-desc&marca=NGK');
  });

  it('en Cascos ofrece talla y color, despliega los tipos y arma las migas de pan', async () => {
    const user = userEvent.setup();
    renderAt('/productos?cat=cascos');
    const sidebar = screen.getByRole('complementary', { name: 'Filtros' });
    await within(sidebar).findByRole('link', { name: 'Pisteros' });
    expect(within(sidebar).getByRole('group', { name: 'Talla' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('group', { name: 'Color' })).toBeInTheDocument();
    const crumbs = screen.getByRole('navigation', { name: 'Migas de pan' });
    expect(within(crumbs).getByText('Cascos')).toHaveAttribute('aria-current', 'page');

    await user.click(within(sidebar).getByRole('checkbox', { name: 'S' }));
    expect(location()).toBe('/productos?cat=cascos&talla=S');
  });

  it('en una subcategoría de Cascos también ofrece talla y color', async () => {
    renderAt('/productos?cat=cascos--pisteros');
    const sidebar = screen.getByRole('complementary', { name: 'Filtros' });
    expect(await within(sidebar).findByRole('group', { name: 'Talla' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('group', { name: 'Color' })).toBeInTheDocument();
  });

  it('fuera de Cascos ignora talla y color de la URL (sin chip ni filtro)', async () => {
    renderAt('/productos?cat=motor&talla=S&color=Negro&marca=VINI');
    await screen.findByText('3 productos');
    expect(searchProducts).toHaveBeenCalledTimes(1);
    expect(searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ cat: 'motor', sizes: [], colors: [], tags: ['VINI'] }),
    );
    expect(screen.queryByRole('button', { name: 'Quitar filtro Talla S' })).not.toBeInTheDocument();
  });

  it('fuera de Cascos no muestra talla ni color', async () => {
    renderAt('/productos?cat=motor');
    const sidebar = screen.getByRole('complementary', { name: 'Filtros' });
    await within(sidebar).findByRole('group', { name: 'Marca o modelo' });
    expect(within(sidebar).queryByRole('group', { name: 'Talla' })).not.toBeInTheDocument();
  });

  it('sin resultados informa y permite limpiar los filtros (RF-10)', async () => {
    const user = userEvent.setup();
    vi.mocked(searchProducts).mockResolvedValue({ total: 0, items: [] });
    renderAt('/productos?q=carburador%20ybr&orden=nombre');
    expect(
      await screen.findByRole('heading', { name: 'Sin resultados para «carburador ybr»' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Preguntar por WhatsApp/ })).toHaveAttribute(
      'href',
      'https://wa.me/50600000000',
    );
    await user.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[0]!);
    expect(location()).toBe('/productos?orden=nombre');
  });

  it('si la consulta falla, explica el error y permite reintentar (RNF-08)', async () => {
    const user = userEvent.setup();
    vi.mocked(searchProducts).mockRejectedValueOnce(new Error('sin conexión'));
    renderAt('/productos');
    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('3 productos')).toBeInTheDocument();
  });

  it('«Reintentar» también vuelve a pedir las categorías y los filtros que fallaron', async () => {
    const user = userEvent.setup();
    // Sin conexión: falla todo (cada consulta se intenta una vez en las pruebas)
    vi.mocked(searchProducts).mockRejectedValueOnce(new Error('sin conexión'));
    vi.mocked(getCategoryTree).mockRejectedValueOnce(new Error('sin conexión'));
    vi.mocked(getFacets).mockRejectedValueOnce(new Error('sin conexión'));
    renderAt('/productos');
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    await waitFor(() => expect(getCategoryTree).toHaveBeenCalledTimes(1));
    await user.click(retry);
    expect(await screen.findByText('3 productos')).toBeInTheDocument();
    expect(getCategoryTree).toHaveBeenCalledTimes(2);
    expect(getFacets).toHaveBeenCalledTimes(2);
    const sidebar = screen.getByRole('complementary', { name: 'Filtros' });
    expect(await within(sidebar).findByRole('link', { name: /Motor/ })).toBeInTheDocument();
  });

  it('pagina y corrige una página que ya no existe', async () => {
    const user = userEvent.setup();
    vi.mocked(searchProducts).mockResolvedValue({ total: 50, items: [product({})] });
    renderAt('/productos?pagina=9');
    await waitFor(() => expect(location()).toBe('/productos?pagina=3'));
    await user.click(await screen.findByRole('button', { name: 'Anterior' }));
    expect(location()).toBe('/productos?pagina=2');
    expect(screen.getByText('Página 2 de 3')).toBeInTheDocument();
  });
});
