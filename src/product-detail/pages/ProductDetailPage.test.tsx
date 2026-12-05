import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import type { ProductDetail } from '../model';
import { getProduct } from '../services';
import { ProductDetailPage } from './ProductDetailPage';

vi.mock('../services', () => ({ getProduct: vi.fn() }));
vi.mock('@/catalog/services', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getCategoryTree: vi.fn(async () => [
    {
      id: 'e',
      slug: 'electrico',
      name: 'Eléctrico',
      parentId: null,
      sortOrder: 1,
      children: [
        {
          id: 'en',
          slug: 'encendido',
          name: 'Encendido',
          parentId: 'e',
          sortOrder: 1,
          children: [],
        },
      ],
    },
    { id: 'm', slug: 'motor', name: 'Motor', parentId: null, sortOrder: 0, children: [] },
  ]),
}));

const ID = '3f1c2a4e-9b7d-4c1e-8a2b-1234567890ab';
const bujia: ProductDetail = {
  id: ID,
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  price: 2475,
  description: 'Bujía de encendido NGK, referencia CR7HSA.',
  imageUrl: null,
  stockStatus: 'disponible',
  size: null,
  colors: [],
  categorySlugs: ['encendido', 'motor'],
  tags: ['CR7HSA', 'NGK'],
};

const renderAt = (id = ID) =>
  renderWithProviders(<ProductDetailPage />, { route: `/productos/${id}`, path: '/productos/:id' });

describe('ProductDetailPage', () => {
  beforeEach(() => {
    vi.mocked(getProduct).mockReset();
    window.localStorage.clear();
  });

  it('muestra los datos del producto, sus categorías y etiquetas', async () => {
    vi.mocked(getProduct).mockResolvedValue(bujia);
    renderAt();

    expect(await screen.findByRole('heading', { level: 1, name: bujia.name })).toBeInTheDocument();
    expect(getProduct).toHaveBeenCalledWith(ID);
    expect(screen.getByText('SKU 10458')).toBeInTheDocument();
    expect(screen.getByText('₡2.475')).toBeInTheDocument();
    expect(screen.getByText('IVA incluido')).toBeInTheDocument();
    expect(screen.getByText(bujia.description!)).toBeInTheDocument();
    expect(screen.getByText('Foto próximamente')).toBeInTheDocument();

    const crumbs = await screen.findByRole('navigation', { name: 'Migas de pan' });
    expect(within(crumbs).getByRole('link', { name: 'Encendido' })).toHaveAttribute(
      'href',
      '/productos?cat=encendido',
    );
    expect(screen.getByRole('link', { name: 'Motor' })).toHaveAttribute(
      'href',
      '/productos?cat=motor',
    );
    expect(
      within(screen.getByRole('list', { name: 'Etiquetas' })).getByRole('link', { name: 'NGK' }),
    ).toHaveAttribute('href', '/productos?marca=NGK');
  });

  it('sin descripción no muestra nada en su lugar; con stock 0 muestra la advertencia', async () => {
    vi.mocked(getProduct).mockResolvedValue({
      ...bujia,
      description: null,
      stockStatus: 'agotado',
    });
    renderAt();
    await screen.findByRole('heading', { level: 1, name: bujia.name });
    expect(screen.queryByText(bujia.description!)).not.toBeInTheDocument();
    expect(screen.getByText('Sin existencias, consulte disponibilidad')).toBeInTheDocument();
    // Se puede agregar igual: la disponibilidad la confirma el vendedor (RF-33)
    expect(screen.getByRole('button', { name: 'Agregar al carrito' })).toBeEnabled();
  });

  it('muestra talla y colores solo si el producto los tiene (cascos)', async () => {
    vi.mocked(getProduct).mockResolvedValue({ ...bujia, size: 'M', colors: ['Negro', 'Rojo'] });
    renderAt();
    expect(await screen.findByText('Talla')).toBeInTheDocument();
    expect(screen.getByText('Negro, Rojo')).toBeInTheDocument();
  });

  it('agrega la cantidad elegida al carrito y avisa con acceso al carrito', async () => {
    vi.mocked(getProduct).mockResolvedValue(bujia);
    renderAt();
    await screen.findByRole('heading', { level: 1, name: bujia.name });

    await userEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
    await userEvent.click(screen.getByRole('button', { name: 'Agregar al carrito' }));

    // Queda guardado en el dispositivo (RF-15)
    const saved = JSON.parse(window.localStorage.getItem('canos-cart-v1') ?? 'null');
    expect(saved.state.lines).toEqual([
      {
        productId: ID,
        sku: '10458',
        name: bujia.name,
        price: 2475,
        imageUrl: null,
        stockStatus: 'disponible',
        quantity: 2,
      },
    ]);
    expect(screen.getByText('Agregado al carrito')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ver carrito' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/carrito');
  });

  it('un producto oculto o inexistente se muestra como no disponible', async () => {
    vi.mocked(getProduct).mockResolvedValue(null);
    renderAt();
    expect(
      await screen.findByRole('heading', { name: 'Este producto no está disponible' }),
    ).toBeInTheDocument();
  });

  it('un id mal formado no consulta la base', async () => {
    renderAt('10458');
    expect(
      await screen.findByRole('heading', { name: 'Este producto no está disponible' }),
    ).toBeInTheDocument();
    expect(getProduct).not.toHaveBeenCalled();
  });

  it('si falla la consulta, permite reintentar', async () => {
    vi.mocked(getProduct).mockRejectedValueOnce(new Error('sin red')).mockResolvedValueOnce(bujia);
    renderAt();
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('heading', { level: 1, name: bujia.name })).toBeInTheDocument();
  });
});
