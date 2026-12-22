import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CatalogModule from '@/catalog';
import type { CategoryNode } from '@/catalog';
import type * as AdminAuthModule from '@/admin-auth';
import { renderWithProviders } from '@/test/render';
import { setTestPanelAccess, withTestPanelAccess } from '@/test/panel-access';
import type { AdminProduct } from '../model';
import { AdminProductFormPage } from './AdminProductFormPage';
import { AdminProductsPage } from './AdminProductsPage';

const services = vi.hoisted(() => ({
  listAdminProducts: vi.fn(),
  getAdminCounters: vi.fn(),
  listDuplicateSkus: vi.fn(),
  setProductsVisibility: vi.fn(),
  listFilteredProductIds: vi.fn(),
  deleteProduct: vi.fn(),
  getAdminProduct: vi.fn(),
  saveProduct: vi.fn(),
  uploadProductImage: vi.fn(),
  removeProductImage: vi.fn(),
  searchTags: vi.fn(),
  findSkuMatches: vi.fn(),
  newId: vi.fn(() => 'nuevo-id'),
}));
vi.mock('@/admin-auth', async (importOriginal) =>
  withTestPanelAccess(await importOriginal<typeof AdminAuthModule>()),
);
vi.mock('../services', () => services);

// jsdom no decodifica imágenes ni dibuja en un lienzo: se simulan abrir y generar la foto
vi.mock('../hooks/load-image', () => ({
  loadImage: vi.fn(async (file: File) => ({
    url: 'blob:original',
    element: {},
    width: 2000,
    height: 1000,
    name: file.name,
  })),
}));
vi.mock('../hooks/render-crop', () => ({
  renderCrop: vi.fn(async () => ({
    full: new Blob(['cuadrada'], { type: 'image/webp' }),
    thumb: new Blob(['mini'], { type: 'image/webp' }),
  })),
}));
vi.mock('../hooks/read-pixels', () => ({
  readPixels: () => {
    throw new Error('sin lienzo');
  },
  pixelsToImage: vi.fn(),
}));
vi.mock('../components/BackgroundRemover/draw-pixels', () => ({ drawPixels: vi.fn() }));

const node = (
  id: string,
  slug: string,
  name: string,
  children: CategoryNode[] = [],
): CategoryNode => ({
  id,
  slug,
  name,
  parentId: null,
  sortOrder: 0,
  children,
});
const tree = [
  node('e', 'electrico', 'Sistema eléctrico', [node('e1', 'encendido', 'Encendido')]),
  node('c', 'cascos', 'Cascos', [node('c1', 'cascos-cross', 'Cross')]),
];

vi.mock('@/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof CatalogModule>();
  return {
    ...actual,
    useCategoryTree: () => ({ data: tree, isLoading: false, isError: false }),
    getProductImageUrl: (path: string | null) => (path ? `https://cdn.test/${path}` : null),
  };
});

const product = (patch: Partial<AdminProduct> = {}): AdminProduct => ({
  id: 'p1',
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  description: null,
  price: 2475,
  basePrice: 2190.2655,
  taxRate: 13,
  stock: 37,
  isActive: true,
  imagePath: null,
  size: null,
  colors: [],
  updatedAt: '2026-12-05T00:00:00Z',
  categories: [{ id: 'e1', slug: 'encendido', name: 'Encendido' }],
  tags: ['NGK'],
  ...patch,
});

beforeEach(() => {
  setTestPanelAccess('admin');
  vi.clearAllMocks();
  services.listAdminProducts.mockResolvedValue({
    items: [
      product(),
      product({
        id: 'p2',
        sku: '10455',
        name: 'Bujía NGK BPR6ES',
        stock: -1.5,
        isActive: false,
        taxRate: 0,
      }),
    ],
    total: 2,
  });
  services.getAdminCounters.mockResolvedValue({
    total: 2,
    published: 1,
    hidden: 1,
    withoutPhoto: 2,
    negativeStock: 1,
  });
  services.listDuplicateSkus.mockResolvedValue([]);
  services.setProductsVisibility.mockResolvedValue(1);
  services.deleteProduct.mockResolvedValue({ imageRemoved: true });
  services.searchTags.mockResolvedValue([]);
  services.findSkuMatches.mockResolvedValue([]);
  services.saveProduct.mockResolvedValue('nuevo-id');
  services.removeProductImage.mockResolvedValue(true);
});

describe('AdminProductsPage', () => {
  it('muestra el inventario con stock (incluido el negativo) y los totales', async () => {
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(within(rows[2]!).getByText('negativo')).toBeInTheDocument();
    expect(within(rows[2]!).getByText(/-1,5/)).toBeInTheDocument();
    expect(screen.getByText('Stock negativo')).toBeInTheDocument();
    expect(screen.getByText('1–2 de 2 productos')).toBeInTheDocument();
  });

  it('la columna «IVA» muestra la tarifa o «Exento» (v2.15)', async () => {
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    const table = await screen.findByRole('table');
    expect(within(table).getByRole('columnheader', { name: 'IVA' })).toBeInTheDocument();
    const rows = within(table).getAllByRole('row');
    expect(within(rows[1]!).getByText('13 %')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('Exento')).toBeInTheDocument();
  });

  it('el interruptor publica u oculta un producto', async () => {
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    const hidden = await screen.findByRole('switch', { name: 'Oculto' });
    await userEvent.click(hidden);
    expect(services.setProductsVisibility).toHaveBeenCalledWith(['p2'], true);
    expect(await screen.findByText('1 producto publicado.')).toBeInTheDocument();
  });

  it('publica los seleccionados por lote', async () => {
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    await userEvent.click(
      await screen.findByRole('checkbox', { name: 'Seleccionar todos los de esta página' }),
    );
    expect(screen.getByText('2 seleccionados')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar' }));
    expect(services.setProductsVisibility).toHaveBeenCalledWith(['p1', 'p2'], false);
  });

  it('oculta todos los resultados del filtro', async () => {
    services.listFilteredProductIds.mockResolvedValue(['p1', 'p2']);
    renderWithProviders(<AdminProductsPage />, { route: '/admin?cat=electrico' });
    await userEvent.click(await screen.findByRole('button', { name: 'Ocultar los 2 del filtro' }));
    expect(services.setProductsVisibility).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: '¿Ocultar 2 productos?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, ocultar' }));
    expect(services.listFilteredProductIds).toHaveBeenCalledWith(
      expect.objectContaining({ category: 'electrico' }),
      ['e', 'e1'],
    );
    expect(services.setProductsVisibility).toHaveBeenCalledWith(['p1', 'p2'], false);
  });

  it('los filtros quedan en la URL', async () => {
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    await userEvent.selectOptions(await screen.findByLabelText('Stock'), 'negativo');
    expect(screen.getByTestId('location')).toHaveTextContent('/admin?stock=negativo');
    await waitFor(() =>
      expect(services.listAdminProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ stock: 'negativo' }),
        null,
      ),
    );
  });

  it('avisa los SKU repetidos sin corregirlos y permite verlos', async () => {
    services.listDuplicateSkus.mockResolvedValue([
      { sku: '10458', total: 2, productIds: ['p1', 'x'] },
    ]);
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    expect(await screen.findByRole('heading', { name: 'Hay 1 SKU repetido' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '10458 (2)' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/admin?q=10458');
  });

  it('elimina con confirmación', async () => {
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar Bujía NGK CR7HSA' }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar este producto?' });
    expect(services.deleteProduct).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, eliminar' }));
    expect(services.deleteProduct).toHaveBeenCalledWith('p1', null);
    expect(await screen.findByText('Producto eliminado.')).toBeInTheDocument();
  });

  it('un error al cargar se dice con honestidad', async () => {
    const { AdminRequestError } = await import('../model');
    services.listAdminProducts.mockRejectedValue(
      new AdminRequestError('cargar los productos', '42501'),
    );
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    expect(
      await screen.findByText(/No se pudo cargar los productos\. Tu cuenta no tiene permiso/),
    ).toBeInTheDocument();
  });
});

describe('AdminProductFormPage', () => {
  const renderNew = () =>
    renderWithProviders(<AdminProductFormPage />, { route: '/admin/productos/nuevo' });

  it('valida los obligatorios y no guarda', async () => {
    renderNew();
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar producto' }));
    expect(await screen.findByText('Escribe el SKU.')).toBeInTheDocument();
    expect(screen.getByText('Escribe el nombre.')).toBeInTheDocument();
    expect(screen.getByText('Escribe el precio.')).toBeInTheDocument();
    expect(screen.getByText('Elige al menos una categoría.')).toBeInTheDocument();
    expect(services.saveProduct).not.toHaveBeenCalled();
  });

  it('crea un producto con stock negativo, categoría y etiquetas', async () => {
    renderNew();
    await userEvent.type(await screen.findByLabelText(/^SKU/), '20001');
    await userEvent.type(screen.getByLabelText(/^Nombre/), 'Bujía de prueba');
    await userEvent.type(screen.getByLabelText(/^Precio sin IVA/), '2475');
    await userEvent.clear(screen.getByLabelText(/^Stock/));
    await userEvent.type(screen.getByLabelText(/^Stock/), '-1,5');
    await userEvent.type(screen.getByLabelText(/^Categorías/), 'encend');
    await userEvent.click(screen.getByRole('button', { name: 'Sistema eléctrico › Encendido' }));
    await userEvent.type(
      screen.getByLabelText('Etiquetas (marcas, modelos, medidas)'),
      'NGK{Enter}',
    );
    expect(screen.queryByLabelText('Talla')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));

    await waitFor(() =>
      expect(services.saveProduct).toHaveBeenCalledWith({
        id: 'nuevo-id',
        sku: '20001',
        name: 'Bujía de prueba',
        description: null,
        basePrice: 2475,
        taxRate: 13,
        stock: -1.5,
        isActive: false,
        size: null,
        colors: [],
        imagePath: null,
        categoryIds: ['e1'],
        tags: ['NGK'],
      }),
    );
    // La navegación ocurre después de guardar: se espera, para que la prueba no dependa de la carga
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/admin$/));
    expect(
      await screen.findByText(
        'Producto creado y oculto: no aparece en el catálogo hasta que lo publiques.',
      ),
    ).toBeInTheDocument();
  });

  it('muestra en vivo el precio final que verá el cliente según la tarifa (v2.15)', async () => {
    renderNew();
    const base = await screen.findByLabelText(/^Precio sin IVA/);
    const rate = screen.getByLabelText(/^Tarifa de IVA/);
    expect(rate).toHaveValue('13');
    expect(screen.queryByText(/El cliente verá/)).not.toBeInTheDocument();
    await userEvent.type(base, '50');
    expect(screen.getByText('El cliente verá: ₡57 · IVA incluido')).toBeInTheDocument();
    await userEvent.clear(rate);
    await userEvent.type(rate, '0');
    expect(
      screen.getByText('El cliente verá: ₡50 (sin nota de IVA por ser exento)'),
    ).toBeInTheDocument();
    await userEvent.clear(rate);
    await userEvent.type(rate, '10');
    expect(screen.getByText('El cliente verá: ₡55 · IVA incluido')).toBeInTheDocument();
  });

  it('guarda el precio sin IVA y la tarifa; el precio final no se manda (v2.15)', async () => {
    renderNew();
    await userEvent.type(await screen.findByLabelText(/^SKU/), '20009');
    await userEvent.type(screen.getByLabelText(/^Nombre/), 'Casco exento');
    await userEvent.type(screen.getByLabelText(/^Precio sin IVA/), '45000,5');
    await userEvent.clear(screen.getByLabelText(/^Tarifa de IVA/));
    await userEvent.type(screen.getByLabelText(/^Tarifa de IVA/), '0');
    await userEvent.type(screen.getByLabelText(/^Categorías/), 'encend');
    await userEvent.click(screen.getByRole('button', { name: 'Sistema eléctrico › Encendido' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));
    await waitFor(() =>
      expect(services.saveProduct).toHaveBeenCalledWith(
        expect.objectContaining({ sku: '20009', basePrice: 45000.5, taxRate: 0 }),
      ),
    );
    expect(services.saveProduct.mock.calls[0]?.[0]).not.toHaveProperty('price');
  });

  it('el interruptor de publicación arranca apagado y decide al guardar', async () => {
    renderNew();
    const toggle = await screen.findByRole('switch', { name: 'Publicar en el catálogo' });
    expect(toggle).not.toBeChecked();
    expect(
      screen.getByRole('heading', { name: 'Oculto: no aparecerá en el catálogo' }),
    ).toBeInTheDocument();
    await userEvent.click(toggle);
    expect(
      screen.getByRole('heading', { name: 'Publicado: aparecerá en el catálogo' }),
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^SKU/), '20002');
    await userEvent.type(screen.getByLabelText(/^Nombre/), 'Filtro de aire');
    await userEvent.type(screen.getByLabelText(/^Precio sin IVA/), '5000');
    await userEvent.type(screen.getByLabelText(/^Categorías/), 'encend');
    await userEvent.click(screen.getByRole('button', { name: 'Sistema eléctrico › Encendido' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));
    await waitFor(() =>
      expect(services.saveProduct).toHaveBeenCalledWith(
        expect.objectContaining({ isActive: true }),
      ),
    );
    expect(
      await screen.findByText('Producto creado y publicado: ya aparece en el catálogo.'),
    ).toBeInTheDocument();
  });

  it('talla y colores solo aparecen para cascos', async () => {
    renderNew();
    await userEvent.type(await screen.findByLabelText(/^Categorías/), 'cross');
    await userEvent.click(screen.getByRole('button', { name: 'Cascos › Cross' }));
    expect(screen.getByLabelText('Talla')).toBeInTheDocument();
    expect(screen.getByLabelText('Colores')).toBeInTheDocument();
  });

  it('avisa si el SKU ya existe, sin bloquear', async () => {
    services.findSkuMatches.mockResolvedValue([{ id: 'p1', name: 'Bujía NGK CR7HSA' }]);
    renderNew();
    await userEvent.type(await screen.findByLabelText(/^SKU/), '10458');
    expect(await screen.findByText(/Este SKU ya lo usa: Bujía NGK CR7HSA/)).toBeInTheDocument();
  });

  it('edita un producto existente y conserva su foto', async () => {
    services.getAdminProduct.mockResolvedValue(
      product({ imagePath: 'products/p1/a.webp', description: 'Bujía de encendido.' }),
    );
    renderWithProviders(<AdminProductFormPage />, {
      route: '/admin/productos/p1',
      path: '/admin/productos/:id',
    });
    expect(await screen.findByRole('heading', { name: 'Editar producto' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nombre/)).toHaveValue('Bujía NGK CR7HSA');
    expect(screen.getByLabelText(/^Precio sin IVA/)).toHaveValue('2190,2655');
    expect(screen.getByLabelText(/^Tarifa de IVA/)).toHaveValue('13');
    expect(screen.getByText('El cliente verá: ₡2.475 · IVA incluido')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Foto del producto' })).toHaveAttribute(
      'src',
      'https://cdn.test/products/p1/a.webp',
    );
    await userEvent.clear(screen.getByLabelText(/^Stock/));
    await userEvent.type(screen.getByLabelText(/^Stock/), '12');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() =>
      expect(services.saveProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'p1',
          basePrice: 2190.2655,
          taxRate: 13,
          stock: 12,
          imagePath: 'products/p1/a.webp',
          tags: ['NGK'],
        }),
      ),
    );
    expect(services.removeProductImage).not.toHaveBeenCalled();
  });

  it('quitar la foto la borra después de guardar', async () => {
    services.getAdminProduct.mockResolvedValue(product({ imagePath: 'products/p1/a.webp' }));
    renderWithProviders(<AdminProductFormPage />, {
      route: '/admin/productos/p1',
      path: '/admin/productos/:id',
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() =>
      expect(services.saveProduct).toHaveBeenCalledWith(
        expect.objectContaining({ imagePath: null }),
      ),
    );
    expect(services.removeProductImage).toHaveBeenCalledWith('products/p1/a.webp');
  });

  it('si guardar falla, lo dice y borra la foto recién subida', async () => {
    const { AdminRequestError } = await import('../model');
    services.saveProduct.mockRejectedValue(new AdminRequestError('guardar el producto', '23514'));
    services.uploadProductImage.mockResolvedValue('products/p1/subida.webp');
    services.getAdminProduct.mockResolvedValue(product());
    renderWithProviders(<AdminProductFormPage />, {
      route: '/admin/productos/p1',
      path: '/admin/productos/:id',
    });
    const input = await screen.findByTestId('image-input');
    await userEvent.upload(input, new File(['x'], 'foto.png', { type: 'image/png' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Mantener el fondo' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Usar esta foto' }));
    expect(await screen.findByText(/foto\.png/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo guardar el producto. Revisa los datos',
    );
    expect(services.uploadProductImage).toHaveBeenCalledWith(
      'p1',
      expect.any(Blob),
      expect.any(Blob),
    );
    expect(services.removeProductImage).toHaveBeenCalledWith('products/p1/subida.webp');
  });

  it('un producto que no existe lo dice', async () => {
    services.getAdminProduct.mockResolvedValue(null);
    renderWithProviders(<AdminProductFormPage />, {
      route: '/admin/productos/x',
      path: '/admin/productos/:id',
    });
    expect(
      await screen.findByRole('heading', { name: 'Este producto no existe' }),
    ).toBeInTheDocument();
  });
});

describe('roles del panel: lo que ve un empleado según sus módulos (v2.14)', () => {
  const renderEdit = () =>
    renderWithProviders(<AdminProductFormPage />, {
      route: '/admin/productos/p1',
      path: '/admin/productos/:id',
    });

  it('solo «Ver productos»: sin crear, stock, publicar ni eliminar', async () => {
    setTestPanelAccess(['productos.ver']);
    services.listAdminProducts.mockResolvedValue({
      items: [
        product({ stock: null }),
        product({ id: 'p2', name: 'Otro', stock: null, isActive: false }),
      ],
      total: 2,
    });
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    const table = await screen.findByRole('table');
    expect(within(table).queryByRole('columnheader', { name: 'Stock' })).not.toBeInTheDocument();
    expect(within(table).queryByRole('checkbox')).not.toBeInTheDocument();
    expect(within(table).queryByRole('switch')).not.toBeInTheDocument();
    expect(within(table).getByText('Oculto')).toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: /^Eliminar/ })).not.toBeInTheDocument();
    expect(within(table).getAllByRole('link', { name: 'Ver' })).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Nuevo producto' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Stock')).not.toBeInTheDocument();
    expect(screen.queryByText('Stock negativo')).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Stock: menor a mayor' })).not.toBeInTheDocument();
  });

  it('con «Publicar y ocultar» y «Eliminar productos» aparecen esas acciones', async () => {
    setTestPanelAccess(['productos.ver', 'productos.publicar', 'productos.eliminar']);
    renderWithProviders(<AdminProductsPage />, { route: '/admin' });
    expect(await screen.findByRole('switch', { name: 'Oculto' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Eliminar Bujía NGK CR7HSA' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo producto' })).not.toBeInTheDocument();
  });

  it('solo «Ver productos»: la ficha se ve sin poder guardar', async () => {
    setTestPanelAccess(['productos.ver']);
    services.getAdminProduct.mockResolvedValue(product({ stock: null }));
    renderEdit();
    expect(await screen.findByRole('heading', { name: 'Producto' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nombre/)).toBeDisabled();
    expect(screen.queryByLabelText(/^Stock/)).not.toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Guardar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Elegir foto' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument();
  });

  it('con «Subir y editar fotos» sin editar: los datos quedan bloqueados pero se puede guardar', async () => {
    setTestPanelAccess(['productos.ver', 'fotos.editar']);
    services.getAdminProduct.mockResolvedValue(product({ stock: null }));
    renderEdit();
    expect(await screen.findByRole('heading', { name: 'Editar producto' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Nombre/)).toBeDisabled();
    expect(screen.getByLabelText(/^Precio sin IVA/)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Elegir foto' })).toBeEnabled();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument();
  });

  it('crear sin «Ver existencias» ni «Publicar»: sin stock ni interruptor, nace oculto', async () => {
    setTestPanelAccess(['productos.ver', 'productos.editar']);
    renderWithProviders(<AdminProductFormPage />, { route: '/admin/productos/nuevo' });
    await userEvent.type(await screen.findByLabelText(/^SKU/), '20003');
    expect(screen.queryByLabelText(/^Stock/)).not.toBeInTheDocument();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Nombre/), 'Cadena');
    await userEvent.type(screen.getByLabelText(/^Precio sin IVA/), '9000');
    await userEvent.type(screen.getByLabelText(/^Categorías/), 'encend');
    await userEvent.click(screen.getByRole('button', { name: 'Sistema eléctrico › Encendido' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar producto' }));
    await waitFor(() =>
      expect(services.saveProduct).toHaveBeenCalledWith(
        expect.objectContaining({ sku: '20003', stock: 0, isActive: false }),
      ),
    );
  });
});

describe('AdminProductFormPage: cambios sin guardar (v2.17)', () => {
  const renderEdit = async () => {
    services.getAdminProduct.mockResolvedValue(product({ imagePath: 'products/p1/a.webp' }));
    renderWithProviders(<AdminProductFormPage />, {
      route: '/admin/productos/p1',
      path: '/admin/productos/:id',
    });
    await screen.findByRole('heading', { name: 'Editar producto' });
  };
  const back = () => screen.getByRole('link', { name: 'Volver a productos' });

  it('sin cambios, «Volver» va directo al listado', async () => {
    await renderEdit();
    await userEvent.click(back());
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/admin$/);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('con cambios pregunta; «Seguir editando» conserva lo escrito', async () => {
    await renderEdit();
    await userEvent.type(screen.getByLabelText(/^Nombre/), ' nueva');
    await userEvent.click(back());

    const dialog = await screen.findByRole('dialog', { name: '¿Salir sin guardar?' });
    expect(
      within(dialog).getByText(
        'Tienes cambios sin guardar en este producto. Si sales, se pierden.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Seguir editando' })).toHaveFocus();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Seguir editando' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/admin/productos/p1');
    expect(screen.getByLabelText(/^Nombre/)).toHaveValue('Bujía NGK CR7HSA nueva');
  });

  it('«Salir sin guardar» sale; «Cancelar» también pregunta', async () => {
    await renderEdit();
    await userEvent.type(screen.getByLabelText(/^Nombre/), ' nueva');
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    const dialog = await screen.findByRole('dialog', { name: '¿Salir sin guardar?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salir sin guardar' }));
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/admin$/);
    expect(services.saveProduct).not.toHaveBeenCalled();
  });

  it('quitar la foto sin guardar también cuenta como cambio', async () => {
    await renderEdit();
    await userEvent.click(screen.getByRole('button', { name: 'Quitar' }));
    await userEvent.click(back());
    expect(await screen.findByRole('dialog', { name: '¿Salir sin guardar?' })).toBeInTheDocument();
  });

  it('después de guardar bien vuelve al listado sin preguntar', async () => {
    await renderEdit();
    await userEvent.type(screen.getByLabelText(/^Nombre/), ' nueva');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/admin$/));
    expect(screen.queryByRole('dialog', { name: '¿Salir sin guardar?' })).not.toBeInTheDocument();
  });

  it('con cambios, recargar o cerrar la pestaña pide confirmación al navegador', async () => {
    await renderEdit();
    const clean = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(clean);
    expect(clean.defaultPrevented).toBe(false);

    await userEvent.type(screen.getByLabelText(/^Nombre/), ' nueva');
    const dirty = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(dirty);
    expect(dirty.defaultPrevented).toBe(true);
  });
});
