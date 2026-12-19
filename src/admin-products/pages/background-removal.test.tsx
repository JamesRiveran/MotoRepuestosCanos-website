import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CatalogModule from '@/catalog';
import type * as AdminAuthModule from '@/admin-auth';
import { renderWithProviders } from '@/test/render';
import { setTestPanelAccess, withTestPanelAccess } from '@/test/panel-access';
import type { AdminProduct, Pixels } from '../model';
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

// jsdom no decodifica, no lee píxeles ni dibuja: se simulan los pasos que usan el lienzo. La vista
// previa usa la lógica real (model/background) sobre una foto sintética.
const imaging = vi.hoisted(() => ({
  loadImage: vi.fn(),
  renderCrop: vi.fn(),
  readPixels: vi.fn(),
  removeImageBackground: vi.fn(),
}));
vi.mock('../hooks/load-image', () => ({ loadImage: imaging.loadImage }));
vi.mock('../hooks/render-crop', () => ({ renderCrop: imaging.renderCrop }));
vi.mock('../hooks/read-pixels', () => ({ readPixels: imaging.readPixels, pixelsToImage: vi.fn() }));
vi.mock('../hooks/remove-background', () => ({
  removeImageBackground: imaging.removeImageBackground,
}));
vi.mock('../components/BackgroundRemover/draw-pixels', () => ({ drawPixels: vi.fn() }));

vi.mock('@/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof CatalogModule>();
  return {
    ...actual,
    useCategoryTree: () => ({ data: [], isLoading: false, isError: false }),
    getProductImageUrl: (path: string | null) => (path ? `https://cdn.test/${path}` : null),
  };
});

const product: AdminProduct = {
  id: 'p1',
  sku: '20001',
  name: 'Casco rojo',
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

/** Foto de 40 × 40: fondo (verde o de cuatro colores) y un producto rojo en el centro. */
function syntheticPhoto(kind: 'verde' | 'mezcla'): Pixels {
  const data = new Uint8ClampedArray(40 * 40 * 4);
  const quadrant = [
    [31, 168, 74],
    [20, 70, 190],
    [240, 200, 20],
    [250, 250, 250],
  ];
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {
      const inside = x >= 12 && x < 28 && y >= 12 && y < 28;
      const bg = kind === 'verde' ? quadrant[0]! : quadrant[(y < 20 ? 0 : 2) + (x < 20 ? 0 : 1)]!;
      data.set([...(inside ? [200, 24, 30] : bg), 255], (y * 40 + x) * 4);
    }
  }
  return { width: 40, height: 40, data };
}

const sinFondo = {
  url: 'blob:sin-fondo',
  element: {},
  width: 2000,
  height: 2000,
  name: 'casco.jpg',
  transparent: true,
};

beforeEach(() => {
  setTestPanelAccess('admin');
  vi.clearAllMocks();
  services.getAdminProduct.mockResolvedValue(product);
  services.searchTags.mockResolvedValue([]);
  services.findSkuMatches.mockResolvedValue([]);
  imaging.loadImage.mockImplementation(async (file: File) => ({
    url: 'blob:original',
    element: {},
    width: 2000,
    height: 2000,
    name: file.name,
  }));
  imaging.readPixels.mockImplementation(() => syntheticPhoto('verde'));
  imaging.removeImageBackground.mockResolvedValue(sinFondo);
  imaging.renderCrop.mockResolvedValue({
    full: new Blob(['cuadrada'], { type: 'image/webp' }),
    thumb: new Blob(['mini'], { type: 'image/webp' }),
  });
});

async function openStep() {
  renderWithProviders(<AdminProductFormPage />, {
    route: '/admin/productos/p1',
    path: '/admin/productos/:id',
  });
  await screen.findByRole('button', { name: 'Reemplazar' });
  fireEvent.change(screen.getByTestId('image-input'), {
    target: { files: [new File(['x'], 'casco.jpg', { type: 'image/jpeg' })] },
  });
  const dialog = await screen.findByRole('dialog', { name: 'Quita el fondo' });
  // «Continuar» se habilita cuando está la primera vista previa (valor diferido): sin esperar,
  // un clic en una máquina lenta cae sobre el botón deshabilitado
  await waitFor(() =>
    expect(within(dialog).getByRole('button', { name: 'Continuar' })).toBeEnabled(),
  );
  return dialog;
}

const status = () => screen.getByTestId('bg-status');
const lastOptions = () => imaging.removeImageBackground.mock.calls.at(-1)?.[1];

describe('quitar el fondo', () => {
  it('detecta el fondo, lo anuncia y enfoca la vista previa; los controles tienen nombre', async () => {
    const dialog = await openStep();
    expect(status()).toHaveTextContent('Fondo detectado: verde.');
    const stage = within(dialog).getByRole('application', { name: 'Vista previa de la foto' });
    expect(stage).toHaveFocus();
    expect(stage).toHaveAccessibleDescription(/flechas y presiona Enter/);
    expect(within(dialog).getByRole('slider', { name: /Tolerancia/ })).toHaveValue('18');
    expect(within(dialog).getByRole('switch', { name: 'Quitar sombras' })).not.toBeChecked();
    expect(within(dialog).getByRole('button', { name: 'Deshacer' })).toBeDisabled();
    expect(within(dialog).getByRole('radio', { name: 'Después' })).toBeChecked();
    expect(within(dialog).getByRole('group', { name: 'Fondo de la vista previa' })).toBeVisible();
  });

  it('«Continuar» quita el fondo de la foto completa y pasa al encuadre con transparencia', async () => {
    const dialog = await openStep();
    fireEvent.change(within(dialog).getByRole('slider', { name: /Tolerancia/ }), {
      target: { value: '25' },
    });
    await userEvent.click(within(dialog).getByRole('switch', { name: 'Quitar sombras' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuar' }));

    const crop = await screen.findByRole('dialog', { name: 'Encuadra la foto' });
    expect(lastOptions()).toMatchObject({ tolerance: 25, removeShadows: true, zones: [] });
    expect(lastOptions().color.rgb).toEqual({ r: 31, g: 168, b: 74 });
    await userEvent.click(within(crop).getByRole('button', { name: 'Usar esta foto' }));
    await waitFor(() => expect(imaging.renderCrop).toHaveBeenCalled());
    const [source, image, , transparent] = imaging.renderCrop.mock.calls[0]!;
    expect(image).toMatchObject({ url: 'blob:sin-fondo' });
    expect(source).toBe(sinFondo.element);
    expect(transparent).toBe(true);
  });

  it('«Mantener el fondo» encuadra la foto original sin quitar nada', async () => {
    const dialog = await openStep();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mantener el fondo' }));
    const crop = await screen.findByRole('dialog', { name: 'Encuadra la foto' });
    await userEvent.click(within(crop).getByRole('button', { name: 'Usar esta foto' }));
    await waitFor(() => expect(imaging.renderCrop).toHaveBeenCalled());
    expect(imaging.removeImageBackground).not.toHaveBeenCalled();
    expect(imaging.renderCrop.mock.calls[0]![1]).toMatchObject({ url: 'blob:original' });
    expect(imaging.renderCrop.mock.calls[0]![3]).toBeFalsy();
  });

  it('con el teclado: quitar una zona, avisar si no es fondo y deshacer', async () => {
    const dialog = await openStep();
    const tool = within(dialog).getByRole('button', { name: 'Quitar también una zona (toca)' });
    await userEvent.click(tool);
    expect(tool).toHaveAttribute('aria-pressed', 'true');

    const stage = within(dialog).getByRole('application', { name: 'Vista previa de la foto' });
    stage.focus();
    await userEvent.keyboard('{Enter}'); // el punto empieza en el centro: el producto rojo
    await waitFor(() => expect(status()).toHaveTextContent(/no se parece al color del fondo/));

    await userEvent.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}');
    await userEvent.keyboard('{Enter}'); // ahora sobre el fondo verde
    await waitFor(() => expect(status()).toHaveTextContent('Zona quitada.'));

    await userEvent.click(within(dialog).getByRole('button', { name: 'Deshacer' }));
    expect(status()).toHaveTextContent('Se deshizo la última zona.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('dialog', { name: 'Encuadra la foto' });
    expect(lastOptions().zones).toHaveLength(1);
  });

  it('elegir el color del fondo tocándolo (con el teclado)', async () => {
    const dialog = await openStep();
    const tool = within(dialog).getByRole('button', { name: 'Cambiar color (toca el fondo)' });
    await userEvent.click(tool);
    within(dialog).getByRole('application').focus();
    await userEvent.keyboard('{Shift>}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{/Shift}');
    await userEvent.keyboard('{Enter}');
    expect(status()).toHaveTextContent('Color del fondo: verde.');
    expect(tool).toHaveAttribute('aria-pressed', 'false');
  });

  it('avisa cuando el fondo no es de un solo color', async () => {
    imaging.readPixels.mockImplementation(() => syntheticPhoto('mezcla'));
    await openStep();
    expect(status()).toHaveTextContent(/No encontramos un fondo de un solo color/);
  });

  it('si no se puede quitar el fondo, lo dice dentro del diálogo y se puede mantener', async () => {
    imaging.removeImageBackground.mockRejectedValueOnce(new Error('sin memoria'));
    const dialog = await openStep();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'No se pudo quitar el fondo. Prueba de nuevo o mantén el fondo.',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Mantener el fondo' }));
    expect(await screen.findByRole('dialog', { name: 'Encuadra la foto' })).toBeVisible();
  });

  it('Cancelar cierra sin cambiar la foto', async () => {
    const dialog = await openStep();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Foto del producto' })).toHaveAttribute(
      'src',
      'https://cdn.test/products/p1/vieja.jpg',
    );
    expect(imaging.removeImageBackground).not.toHaveBeenCalled();
  });
});
