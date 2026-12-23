import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import type { ProductDetail } from '../model';
import { getProduct } from '../services';
import { ProductDetailPage } from './ProductDetailPage';

vi.mock('../services', () => ({ getProduct: vi.fn() }));
// El brillo del fondo espera al fin de la carga (useAfterLoad); aquí se decide a mano
const afterLoad = vi.hoisted(() => ({ ready: false }));
vi.mock('@/shared/layout/useAfterLoad', () => ({ useAfterLoad: () => afterLoad.ready }));
const { getCategoryTree } = vi.hoisted(() => ({ getCategoryTree: vi.fn() }));
vi.mock('@/catalog/services', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getCategoryTree,
}));
const CATEGORY_TREE = [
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
];

const ID = '3f1c2a4e-9b7d-4c1e-8a2b-1234567890ab';
const bujia: ProductDetail = {
  id: ID,
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  price: 2475,
  taxRate: 13,
  description: 'Bujía de encendido NGK, referencia CR7HSA.',
  imageUrl: null,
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
    getCategoryTree.mockReset().mockImplementation(async () => CATEGORY_TREE);
    window.localStorage.clear();
    afterLoad.ready = false;
  });

  it('el brillo rojo del fondo solo aparece después de la carga (adorno, oculto a lectores)', async () => {
    vi.mocked(getProduct).mockResolvedValue(bujia);
    const first = renderAt();
    expect(await screen.findByRole('heading', { name: bujia.name })).toBeInTheDocument();
    expect(screen.queryByTestId('product-glow')).not.toBeInTheDocument();
    first.unmount();

    afterLoad.ready = true;
    renderAt();
    expect(await screen.findByRole('heading', { name: bujia.name })).toBeInTheDocument();
    expect(screen.getByTestId('product-glow')).toHaveAttribute('aria-hidden', 'true');
  });

  it('un producto exento no lleva nota de IVA (v2.21)', async () => {
    vi.mocked(getProduct).mockResolvedValue({ ...bujia, taxRate: 0 });
    renderAt();
    expect(await screen.findByRole('heading', { level: 1, name: bujia.name })).toBeInTheDocument();
    expect(screen.getByText('₡2.475')).toBeInTheDocument();
    expect(screen.queryByText(/exento/i)).not.toBeInTheDocument();
    expect(screen.queryByText('IVA incluido')).not.toBeInTheDocument();
  });

  it('un producto con IVA dice «IVA incluido»', async () => {
    vi.mocked(getProduct).mockResolvedValue(bujia);
    renderAt();
    expect(await screen.findByText('IVA incluido')).toBeInTheDocument();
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

  it('mientras cargan las categorías guarda la línea del antetítulo (nada se mueve al llegar)', async () => {
    vi.mocked(getProduct).mockResolvedValue(bujia);
    let release: () => void = () => undefined;
    getCategoryTree.mockImplementationOnce(
      () => new Promise((resolve) => (release = () => resolve(CATEGORY_TREE))),
    );
    renderAt();

    expect(await screen.findByRole('heading', { level: 1, name: bujia.name })).toBeInTheDocument();
    const placeholder = screen.getByTestId('eyebrow-placeholder');
    expect(placeholder).toHaveAttribute('aria-hidden', 'true');
    expect(placeholder.textContent).toBe('\u00a0');

    release();
    await waitFor(() =>
      expect(screen.queryByTestId('eyebrow-placeholder')).not.toBeInTheDocument(),
    );
    expect(screen.getAllByRole('link', { name: 'Encendido' })).toHaveLength(2);
  });

  it('un producto sin categorías no reserva la línea del antetítulo', async () => {
    vi.mocked(getProduct).mockResolvedValue({ ...bujia, categorySlugs: [] });
    getCategoryTree.mockImplementationOnce(() => new Promise(() => undefined));
    renderAt();

    expect(await screen.findByRole('heading', { level: 1, name: bujia.name })).toBeInTheDocument();
    expect(screen.queryByTestId('eyebrow-placeholder')).not.toBeInTheDocument();
  });

  it('sin descripción no muestra nada en su lugar ni ningún dato de stock', async () => {
    vi.mocked(getProduct).mockResolvedValue({ ...bujia, description: null });
    renderAt();
    await screen.findByRole('heading', { level: 1, name: bujia.name });
    expect(screen.queryByText(bujia.description!)).not.toBeInTheDocument();
    expect(screen.queryByText(/existencias|agotado/i)).not.toBeInTheDocument();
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
        taxRate: 13,
        imageUrl: null,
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

  it('consulta el producto por WhatsApp sin tocar el carrito (RF-17, RF-21)', async () => {
    vi.mocked(getProduct).mockResolvedValue(bujia);
    renderAt();
    await screen.findByRole('heading', { level: 1, name: bujia.name });

    await userEvent.click(
      screen.getByRole('button', { name: 'Consultar este repuesto por WhatsApp' }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Antes de continuar' });
    expect(dialog).toHaveTextContent('no confirma disponibilidad');
    const link = within(dialog).getByRole('link', { name: 'Abrir WhatsApp' });
    const text = new URL(link.getAttribute('href')!).searchParams.get('text');
    expect(text).toContain(
      [
        'Me gustaría consultar información y disponibilidad de este producto:',
        'Bujía NGK CR7HSA',
        'SKU: 10458',
      ].join('\n'),
    );

    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);
    expect(
      screen.getByRole('dialog', { name: 'Abrimos WhatsApp con tu mensaje' }),
    ).toBeInTheDocument();
    expect(window.localStorage.getItem('canos-cart-v1')).toBeNull();
  });
});
