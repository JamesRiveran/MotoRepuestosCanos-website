import type { Locator, Page, TestInfo } from '@playwright/test';
import { expect, test } from './support/test';
import {
  adminCredentials,
  deleteLeftoverTestProducts,
  E2E_SKU_PREFIX,
  MISSING_CREDENTIALS,
  signIn,
} from './support/admin';
import { inspectStoredPhoto, keepBackground, pickTestPhoto } from './support/photo';
import { setupPhotoStorage, waitForPhotoUpload } from './support/photo-storage';
import { pinch, touchDrag } from './support/touch';

/*
 * Encuadre de la foto al estilo de la foto de perfil (requerimientos v2.11). Sube una foto de
 * 1600 × 800 con cuatro columnas de colores (rojo, verde, azul, amarillo de 400 px cada una), la
 * encuadra y comprueba con los colores que la foto guardada es justo la zona elegida. Escribe en la
 * base real con el administrador de prueba (producto oculto con SKU «E2E-FOTO-…») y borra el
 * producto y su foto. Escritorio (Chromium) y Pixel 7 con toques reales; en Firefox no corre, y en
 * WebKit (iPhone 13) se omite: Playwright no simula toques reales ahí (se revisa en iPhone real).
 */
const credentials = adminCredentials();
test.skip(!credentials, MISSING_CREDENTIALS);

type Kind = 'MOVER' | 'COMPLETA';
const prefixFor = (project: string, kind: Kind) =>
  `${E2E_SKU_PREFIX}FOTO-${project.toUpperCase()}-${kind}-`;

const SKU_ANNOTATION = 'sku-de-prueba';

/**
 * SKU único de la prueba en curso (también entre repeticiones en paralelo); queda anotado para que
 * afterEach borre solo su producto.
 */
function claimSku(testInfo: TestInfo, kind: Kind) {
  const sku = `${prefixFor(testInfo.project.name, kind)}${Date.now()}-${testInfo.workerIndex}-${testInfo.repeatEachIndex}`;
  testInfo.annotations.push({ type: SKU_ANNOTATION, description: sku });
  return sku;
}

/*
 * Limpieza por prueba, no por archivo: con fullyParallel cada prueba puede correr en otro worker, y
 * un afterAll que borrara los prefijos de las dos se llevaba el producto de la que seguía en curso.
 */
// Playwright exige desestructurar los fixtures aunque no se use ninguno
// eslint-disable-next-line no-empty-pattern
test.afterEach(async ({}, testInfo) => {
  const sku = testInfo.annotations.find((a) => a.type === SKU_ANNOTATION)?.description;
  if (credentials && sku) await deleteLeftoverTestProducts(credentials, sku);
});

/** Llena el formulario de un producto nuevo y elige la foto por zonas: devuelve el diálogo. */
async function newProductWithZonedPhoto(page: Page, sku: string) {
  await setupPhotoStorage(page);
  await signIn(page, credentials!);
  await page.goto('/admin/productos/nuevo');
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo producto' })).toBeVisible();
  // Exacto: el buscador del listado («Buscar por nombre o SKU») sigue en pantalla un instante
  await page.getByRole('textbox', { name: 'SKU', exact: true }).fill(sku);
  await page.getByLabel('Nombre').fill(`Producto de prueba E2E foto ${sku}`);
  await page.getByLabel('Precio sin IVA (₡)').fill('1234');
  await page.getByLabel('Stock').fill('1');
  await page.getByPlaceholder(/Buscar categoría para agregar/).fill('frenos');
  await page
    .getByRole('list', { name: 'Categorías encontradas' })
    .getByRole('button')
    .first()
    .click();
  await pickTestPhoto(page, 1600, 800, 'zonas');
  await keepBackground(page);
  const dialog = page.getByRole('dialog', { name: 'Encuadra la foto' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('application', { name: 'Encuadre de la foto' })).toBeFocused();
  return dialog;
}

/** Usa la foto, guarda y lee la foto guardada (con la zona de color en los puntos pedidos). */
async function useSaveAndInspect(page: Page, dialog: Locator, samplesAt: number[]) {
  const use = dialog.getByRole('button', { name: 'Usar esta foto' });
  await expect(use).toBeInViewport();
  await use.click();
  await expect(dialog).toBeHidden();
  const upload = waitForPhotoUpload(page);
  await page.getByRole('button', { name: 'Guardar producto' }).click();
  const path = await upload;
  // Escribe en la base real: con varias pruebas en paralelo puede pasar de 10 s
  await expect(page.getByText(/Producto creado y oculto/)).toBeVisible({ timeout: 30_000 });
  const [, productId] = path.split('/');
  await page.goto(`/admin/productos/${productId}`);
  const image = page.getByRole('img', { name: 'Foto del producto' });
  await expect(image).toHaveAttribute('src', new RegExp(`${path.replace(/\./g, '\\.')}$`));
  const src = (await image.getAttribute('src'))!;
  // La miniatura de 400 px (tarjetas, carrito, lupa) se guarda junto a la foto
  const thumb = await inspectStoredPhoto(page, src.replace(/(\.[a-z]+)$/, '-400$1'));
  expect(thumb.width).toBe(thumb.height);
  expect(thumb.width).toBeLessThanOrEqual(400);
  return inspectStoredPhoto(page, src, samplesAt);
}

test('panel: arrastrar y hacer zoom elige qué parte de la foto queda en la tarjeta', async ({
  page,
  isMobile,
  browserName,
}, testInfo) => {
  test.skip(browserName === 'webkit', 'Playwright no simula toques reales en WebKit');
  const sku = claimSku(testInfo, 'MOVER');
  const dialog = await newProductWithZonedPhoto(page, sku);
  const status = page.getByTestId('crop-zoom-status');
  const frame = (await page.getByTestId('crop-frame').boundingBox())!;
  const center = { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };

  // Al abrir, la foto llena el cuadro (zoom 100 %) y fuera del cuadro se ve el resto, oscurecido
  await expect(status).toHaveText('Zoom: 100 %');
  const area = (await page.getByTestId('crop-area').boundingBox())!;
  expect(area.width).toBeGreaterThan(frame.width);

  // Mover la foto a la derecha hasta el borde (sin zoom previo): el cuadro queda en las columnas
  // roja y verde (x 0–800). Luego acercar al doble sin mover el centro: x 200–600.
  if (isMobile) {
    const box = (await dialog.boundingBox())!;
    expect(Math.round(box.width)).toBe(page.viewportSize()!.width);
    await touchDrag(
      page,
      { x: frame.x + 10, y: center.y },
      { x: frame.x + frame.width - 10, y: center.y },
    );
    await pinch(page, center, 60, 120);
  } else {
    await page.mouse.move(center.x, center.y);
    await page.mouse.down();
    await page.mouse.move(center.x + 700, center.y, { steps: 10 });
    await page.mouse.up();
    await page.keyboard.press('+');
    await page.keyboard.press('-');
    await expect(status).toHaveText('Zoom: 100 %');
    await dialog.getByRole('slider', { name: /Zoom/ }).fill('2');
  }
  await expect(status).toHaveText('Zoom: 200 %');

  const stored = await useSaveAndInspect(page, dialog, [0.05, 0.25, 0.75, 0.95]);
  testInfo.annotations.push({ type: 'foto', description: JSON.stringify(stored) });
  expect(stored.width).toBe(stored.height);
  expect(Math.abs(stored.width - 400)).toBeLessThanOrEqual(4);
  expect(stored.zones).toEqual(['rojo', 'rojo', 'verde', 'verde']);
  expect(stored.cornerAlpha).toBe(255);
  if (browserName === 'chromium') expect(stored.type).toBe('image/webp');

  expect(await deleteLeftoverTestProducts(credentials!, sku)).toBe(1);
});

test('panel: «Mostrar completa» guarda la foto entera con márgenes transparentes', async ({
  page,
  isMobile,
}, testInfo) => {
  test.skip(isMobile, 'Basta en escritorio: los gestos táctiles se prueban arriba');
  const sku = claimSku(testInfo, 'COMPLETA');
  const dialog = await newProductWithZonedPhoto(page, sku);
  await dialog.getByRole('switch', { name: 'Mostrar completa' }).click();
  await expect(page.getByTestId('crop-zoom-status')).toHaveText('Zoom: 50 %');

  const stored = await useSaveAndInspect(page, dialog, [0.1, 0.4, 0.6, 0.9]);
  expect([stored.width, stored.height]).toEqual([1200, 1200]);
  expect(stored.zones).toEqual(['rojo', 'verde', 'azul', 'amarillo']);
  expect(stored.cornerAlpha).toBe(0);
  expect(stored.centerAlpha).toBe(255);

  expect(await deleteLeftoverTestProducts(credentials!, sku)).toBe(1);
});
