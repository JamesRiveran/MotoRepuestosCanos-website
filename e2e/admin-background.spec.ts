import { expect, test } from './support/test';
import {
  adminCredentials,
  deleteLeftoverTestProducts,
  E2E_SKU_PREFIX,
  MISSING_CREDENTIALS,
  signIn,
} from './support/admin';
import { pickTestPhoto, readStoredPixels } from './support/photo';
import { setupPhotoStorage, waitForPhotoUpload } from './support/photo-storage';

/*
 * Quitar el fondo de color sólido (requerimientos v2.12). Sube una foto de 1200 × 900: disco rojo
 * sobre fondo verde, con un logo blanco adentro (no toca el borde: se conserva) y un hueco verde que
 * se quita tocándolo. Quita el fondo, encuadra y comprueba en la foto guardada que las esquinas y
 * el hueco quedaron transparentes y que el disco y el logo siguen intactos. Escribe en la base real
 * con el administrador de prueba (producto oculto con SKU «E2E-FONDO-…») y borra el producto y su
 * foto. En Pixel 7 toca la foto con el dedo.
 */
const credentials = adminCredentials();
test.skip(!credentials, MISSING_CREDENTIALS);

const prefixFor = (project: string) => `${E2E_SKU_PREFIX}FONDO-${project.toUpperCase()}-`;

// Playwright exige desestructurar los fixtures aunque no se use ninguno
// eslint-disable-next-line no-empty-pattern
test.afterAll(async ({}, testInfo) => {
  if (credentials) await deleteLeftoverTestProducts(credentials, prefixFor(testInfo.project.name));
});

/*
 * La foto mide 1200 × 900 y el encuadre inicial toma el cuadrado central (x de 150 a 1050): en la
 * foto guardada (900 × 900) el hueco queda en x = 0,35, el logo en x = 0,62 y el borde superior del
 * disco en y = 0,26.
 */
const HOLE: [number, number] = [0.35, 0.5];
const LOGO: [number, number] = [0.62, 0.5];
const RING: [number, number] = [0.5, 0.26];
const CORNERS: [number, number][] = [
  [0.003, 0.003],
  [0.997, 0.003],
  [0.003, 0.997],
  [0.997, 0.997],
];

test('panel: quitar el fondo verde deja las esquinas transparentes y el producto intacto', async ({
  page,
  isMobile,
  browserName,
}, testInfo) => {
  const sku = `${prefixFor(testInfo.project.name)}${Date.now()}`;
  await setupPhotoStorage(page);
  await signIn(page, credentials!);
  await page.goto('/admin/productos/nuevo');
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo producto' })).toBeVisible();
  // Exacto: el buscador del listado («Buscar por nombre o SKU») sigue en pantalla un instante
  await page.getByRole('textbox', { name: 'SKU', exact: true }).fill(sku);
  await page.getByLabel('Nombre').fill(`Producto de prueba E2E fondo ${sku}`);
  await page.getByLabel('Precio sin IVA (₡)').fill('1234');
  await page.getByLabel('Stock').fill('1');
  await page.getByPlaceholder(/Buscar categoría para agregar/).fill('frenos');
  await page
    .getByRole('list', { name: 'Categorías encontradas' })
    .getByRole('button')
    .first()
    .click();

  await pickTestPhoto(page, 1200, 900, 'fondo');
  const step = page.getByRole('dialog', { name: 'Quita el fondo' });
  const status = step.getByTestId('bg-status');
  await expect(status).toHaveText('Fondo detectado: verde.');

  // El hueco no toca el borde: se quita tocándolo (en la vista previa, la foto entera)
  await step.getByRole('button', { name: 'Quitar también una zona (toca)' }).click();
  const photo = step.getByTestId('bg-photo');
  const box = (await photo.boundingBox())!;
  const position = { x: box.width * (450 / 1200), y: box.height * 0.5 };
  if (isMobile) await photo.tap({ position });
  else await photo.click({ position });
  await expect(status).toHaveText('Zona quitada.');

  await step.getByRole('button', { name: 'Continuar' }).click();
  const cropper = page.getByRole('dialog', { name: 'Encuadra la foto' });
  await expect(cropper).toBeVisible({ timeout: 20_000 });
  const use = cropper.getByRole('button', { name: 'Usar esta foto' });
  await expect(use).toBeInViewport();
  await use.click();
  await expect(cropper).toBeHidden();

  const upload = waitForPhotoUpload(page);
  await page.getByRole('button', { name: 'Guardar producto' }).click();
  const path = await upload;
  // Escribe en la base real: con varias pruebas en paralelo puede pasar de 10 s
  await expect(page.getByText(/Producto creado y oculto/)).toBeVisible({ timeout: 30_000 });
  await page.goto(`/admin/productos/${path.split('/')[1]}`);
  const image = page.getByRole('img', { name: 'Foto del producto' });
  await expect(image).toHaveAttribute('src', new RegExp(`${path.replace(/\./g, '\\.')}$`));

  const stored = await readStoredPixels(page, (await image.getAttribute('src'))!, [
    ...CORNERS,
    HOLE,
    LOGO,
    RING,
  ]);
  if (browserName === 'chromium') expect(stored.type).toBe('image/webp');
  expect(stored.width).toBe(900);
  expect(stored.height).toBe(900);
  const [c1, c2, c3, c4, hole, logo, ring] = stored.pixels;
  expect([c1, c2, c3, c4].map((p) => p!.a)).toEqual([0, 0, 0, 0]);
  expect(hole!.a).toBe(0);
  expect(logo!.a).toBe(255);
  expect(Math.min(logo!.r, logo!.g, logo!.b)).toBeGreaterThan(235);
  expect(ring!.a).toBe(255);
  expect(ring!.r).toBeGreaterThan(170);
  expect(ring!.g).toBeLessThan(60);
});
