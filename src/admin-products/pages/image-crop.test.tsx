import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CatalogModule from '@/catalog';
import type * as AdminAuthModule from '@/admin-auth';
import { renderWithProviders } from '@/test/render';
import { setTestPanelAccess, withTestPanelAccess } from '@/test/panel-access';
import type { AdminProduct } from '../model';
import { AdminProductFormPage } from './AdminProductFormPage';

const services = vi.hoisted(() => ({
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
const imaging = vi.hoisted(() => ({
  loadImage: vi.fn(),
  renderCrop: vi.fn(),
}));
vi.mock('../hooks/load-image', () => ({ loadImage: imaging.loadImage }));
vi.mock('../hooks/render-crop', () => ({ renderCrop: imaging.renderCrop }));
// Sin lienzo no hay vista previa del paso «Quitar fondo»: aquí se mantiene el fondo
vi.mock('../hooks/read-pixels', () => ({
  readPixels: () => {
    throw new Error('sin lienzo');
  },
  pixelsToImage: vi.fn(),
}));
vi.mock('../components/BackgroundRemover/draw-pixels', () => ({ drawPixels: vi.fn() }));

vi.mock('@/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof CatalogModule>();
  return {
    ...actual,
    useCategoryTree: () => ({
      data: [{ id: 'm', slug: 'motor', name: 'Motor', parentId: null, sortOrder: 0, children: [] }],
      isLoading: false,
      isError: false,
    }),
    getProductImageUrl: (path: string | null) => (path ? `https://cdn.test/${path}` : null),
  };
});

const product: AdminProduct = {
  id: 'p1',
  sku: '20001',
  name: 'Escape deportivo',
  description: null,
  price: 85000,
  basePrice: 75221.2389,
  taxRate: 13,
  stock: 2,
  isActive: true,
  imagePath: 'products/p1/vieja.jpg',
  size: null,
  colors: [],
  updatedAt: '2026-12-15T00:00:00Z',
  categories: [{ id: 'm', slug: 'motor', name: 'Motor' }],
  tags: [],
};

beforeEach(() => {
  setTestPanelAccess('admin');
  vi.clearAllMocks();
  services.getAdminProduct.mockResolvedValue(product);
  services.searchTags.mockResolvedValue([]);
  services.findSkuMatches.mockResolvedValue([]);
  // Foto de un escape: el doble de ancha que alta
  imaging.loadImage.mockImplementation(async (file: File) => ({
    url: 'blob:original',
    element: {},
    width: 2000,
    height: 1000,
    name: file.name,
  }));
  imaging.renderCrop.mockResolvedValue({
    full: new Blob(['cuadrada'], { type: 'image/webp' }),
    thumb: new Blob(['mini'], { type: 'image/webp' }),
  });
});

async function openCropper() {
  renderWithProviders(<AdminProductFormPage />, {
    route: '/admin/productos/p1',
    path: '/admin/productos/:id',
  });
  const replace = await screen.findByRole('button', { name: 'Reemplazar' });
  replace.focus();
  // Como un clic en «Reemplazar»: el selector de archivos no se lleva el foco
  fireEvent.change(screen.getByTestId('image-input'), {
    target: { files: [new File(['x'], 'escape.jpg', { type: 'image/jpeg' })] },
  });
  await keepBackground();
  return { dialog: await screen.findByRole('dialog', { name: 'Encuadra la foto' }), replace };
}

async function keepBackground() {
  const step = await screen.findByRole('dialog', { name: 'Quita el fondo' });
  await userEvent.click(within(step).getByRole('button', { name: 'Mantener el fondo' }));
}

const lastCrop = () => imaging.renderCrop.mock.calls.at(-1)?.[2];

describe('encuadre de la foto', () => {
  it('abre el encuadre con el marco enfocado y usa el recorte cuadrado centrado', async () => {
    await openCropper();
    const frame = screen.getByRole('application', { name: 'Encuadre de la foto' });
    expect(frame).toHaveFocus();
    expect(frame).toHaveAccessibleDescription(/flechas para mover/);
    expect(screen.getByRole('slider', { name: /Zoom/ })).toHaveAttribute('aria-valuetext', '100 %');

    await userEvent.click(screen.getByRole('button', { name: 'Usar esta foto' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(lastCrop()).toEqual({ zoom: 1, centerX: 1000, centerY: 500, showWhole: false });
    expect(await screen.findByText(/escape\.jpg · 1 KB \(se sube al guardar\)/)).toBeVisible();
  });

  it('se sube la imagen generada (WebP) al guardar', async () => {
    await openCropper();
    await userEvent.click(screen.getByRole('button', { name: 'Usar esta foto' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }));
    await waitFor(() =>
      expect(services.uploadProductImage).toHaveBeenCalledWith(
        'p1',
        expect.objectContaining({ type: 'image/webp', size: 8 }),
        expect.objectContaining({ type: 'image/webp', size: 4 }),
      ),
    );
  });

  it('teclado: + acerca y lo anuncia, las flechas no salen del diálogo, Restablecer vuelve', async () => {
    await openCropper();
    const frame = screen.getByRole('application');
    await userEvent.keyboard('++');
    expect(screen.getByTestId('crop-zoom-status')).toHaveTextContent('Zoom: 121 %');
    expect(screen.getByRole('slider', { name: /Zoom/ })).toHaveAttribute('aria-valuetext', '121 %');
    await userEvent.keyboard('-');
    expect(screen.getByTestId('crop-zoom-status')).toHaveTextContent('Zoom: 110 %');
    await userEvent.keyboard('{ArrowLeft}');
    expect(frame).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Restablecer' }));
    expect(screen.getByTestId('crop-zoom-status')).toHaveTextContent('Zoom: 100 %');
  });

  it('el deslizador y los botones cambian el zoom dentro de los límites', async () => {
    await openCropper();
    const slider = screen.getByRole('slider', { name: /Zoom/ });
    expect(screen.getByRole('button', { name: 'Alejar' })).toBeDisabled();
    fireEvent.change(slider, { target: { value: '2' } });
    expect(slider).toHaveAttribute('aria-valuetext', '200 %');
    await userEvent.click(screen.getByRole('button', { name: 'Acercar' }));
    expect(slider).toHaveAttribute('aria-valuetext', '220 %');
    await userEvent.click(screen.getByRole('button', { name: 'Usar esta foto' }));
    await waitFor(() => expect(lastCrop()).toMatchObject({ zoom: 2.2, showWhole: false }));
  });

  it('«Mostrar completa» encaja la foto entera con márgenes', async () => {
    await openCropper();
    await userEvent.click(screen.getByRole('switch', { name: 'Mostrar completa' }));
    expect(screen.getByRole('switch', { name: 'Mostrar completa' })).toBeChecked();
    const slider = screen.getByRole('slider', { name: /Zoom/ });
    expect(slider).toHaveAttribute('min', '0.5');
    expect(slider).toHaveAttribute('aria-valuetext', '50 %');
    await userEvent.click(screen.getByRole('button', { name: 'Usar esta foto' }));
    await waitFor(() =>
      expect(lastCrop()).toEqual({ zoom: 0.5, centerX: 1000, centerY: 500, showWhole: true }),
    );
  });

  it('Cancelar no cambia la foto actual y devuelve el foco', async () => {
    const { dialog, replace } = await openCropper();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(replace).toHaveFocus();
    expect(screen.getByRole('img', { name: 'Foto del producto' })).toHaveAttribute(
      'src',
      'https://cdn.test/products/p1/vieja.jpg',
    );
    expect(screen.getByText('Para cambiar el encuadre, vuelve a subir la foto.')).toBeVisible();
    expect(imaging.renderCrop).not.toHaveBeenCalled();
  });

  it('Escape también cancela', async () => {
    await openCropper();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(imaging.renderCrop).not.toHaveBeenCalled();
  });

  it('si la foto no se puede abrir o generar, lo dice', async () => {
    imaging.loadImage.mockRejectedValueOnce(new Error('dañada'));
    renderWithProviders(<AdminProductFormPage />, {
      route: '/admin/productos/p1',
      path: '/admin/productos/:id',
    });
    await screen.findByRole('button', { name: 'Reemplazar' });
    await userEvent.upload(
      screen.getByTestId('image-input'),
      new File(['x'], 'mala.jpg', { type: 'image/jpeg' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo abrir la foto. Prueba con otra.',
    );

    imaging.renderCrop.mockResolvedValueOnce(null);
    await userEvent.upload(
      screen.getByTestId('image-input'),
      new File(['x'], 'enorme.png', { type: 'image/png' }),
    );
    await keepBackground();
    await userEvent.click(await screen.findByRole('button', { name: 'Usar esta foto' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo preparar la foto. Prueba con otra.',
    );
  });
});
