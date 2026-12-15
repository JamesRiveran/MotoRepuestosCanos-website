import { expect, test } from '@playwright/test';
import {
  adminCredentials,
  deleteLeftoverTestProducts,
  E2E_SKU_PREFIX,
  MISSING_CREDENTIALS,
  signIn,
} from './support/admin';
import { inspectStoredPhoto, pickTestPhoto } from './support/photo';

/*
 * Encuadre de la foto del producto (requerimientos v2.10): sube una foto apaisada, la encuadra y
 * comprueba que lo guardado en el almacenamiento es cuadrado. Escribe en la base real con el
 * administrador de prueba (producto oculto con SKU «E2E-FOTO-…») y al final lo borra con su foto.
 * Corre en escritorio (Chromium) y en móvil (Pixel 7 e iPhone 13); en Firefox no.
 */
const credentials = adminCredentials();
test.skip(!credentials, MISSING_CREDENTIALS);

const prefixFor = (project: string) => `${E2E_SKU_PREFIX}FOTO-${project.toUpperCase()}-`;

// Playwright exige desestructurar los fixtures aunque no se use ninguno
// eslint-disable-next-line no-empty-pattern
test.afterAll(async ({}, testInfo) => {
  if (credentials) await deleteLeftoverTestProducts(credentials, prefixFor(testInfo.project.name));
});

test('panel: encuadrar la foto y guardarla cuadrada', async ({ page, isMobile }, testInfo) => {
  const prefix = prefixFor(testInfo.project.name);
  const stamp = Date.now();
  const sku = `${prefix}${stamp}`;
  await signIn(page, credentials!);
  await page.goto('/admin/productos/nuevo');
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo producto' })).toBeVisible();
  await page.getByLabel('SKU').fill(sku);
  await page.getByLabel('Nombre').fill(`Producto de prueba E2E foto ${stamp}`);
  await page.getByLabel('Precio final (₡, IVA incluido)').fill('1234');
  await page.getByLabel('Stock').fill('1');
  await page.getByPlaceholder(/Buscar categoría para agregar/).fill('frenos');
  await page
    .getByRole('list', { name: 'Categorías encontradas' })
    .getByRole('button')
    .first()
    .click();

  // Foto apaisada de 1600 × 800: se abre el encuadre con el marco enfocado
  await pickTestPhoto(page, 1600, 800);
  const dialog = page.getByRole('dialog', { name: 'Encuadra la foto' });
  await expect(dialog).toBeVisible();
  const frame = dialog.getByRole('application', { name: 'Foto en el cuadrado de la tarjeta' });
  await expect(frame).toBeFocused();
  const status = page.getByTestId('crop-zoom-status');
  const use = dialog.getByRole('button', { name: 'Usar esta foto' });

  let expected: { side: number; transparentCorner: boolean };
  if (isMobile) {
    // Pantalla completa, con el marco y los botones a la vista
    const viewport = page.viewportSize()!;
    const box = (await dialog.boundingBox())!;
    expect(Math.round(box.width)).toBe(viewport.width);
    await expect(frame).toBeInViewport({ ratio: 1 });
    // «Mostrar completa»: la foto entera con márgenes transparentes arriba y abajo
    await dialog.getByRole('switch', { name: 'Mostrar completa' }).click();
    await expect(status).toHaveText('Zoom: 50 %');
    expected = { side: 1200, transparentCorner: true };
  } else {
    // Teclado (+ acerca, flechas mueven), rueda y arrastre con el mouse
    await page.keyboard.press('+');
    await page.keyboard.press('+');
    await page.keyboard.press('+');
    await expect(status).toHaveText('Zoom: 133 %');
    await page.keyboard.press('ArrowLeft');
    await expect(frame).toBeFocused();
    const box = (await frame.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -200);
    await expect(status).not.toHaveText('Zoom: 133 %');
    await page.mouse.wheel(0, 200);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(status).toHaveText('Zoom: 133 %');
    // Lado del recorte: 800 / 1,331 = 601 px de la foto (no se agranda a 1200)
    expected = { side: 601, transparentCorner: false };
  }
  await expect(use).toBeInViewport();
  await use.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/foto-prueba\.png · .* \(se sube al guardar\)/)).toBeVisible();

  // Guardar: la ruta de la foto subida dice el id del producto
  const upload = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && /\/storage\/v1\/object\/product-images\//.test(request.url()),
  );
  await page.getByRole('button', { name: 'Guardar producto' }).click();
  const path = new URL((await upload).url()).pathname.split('/product-images/')[1]!;
  await expect(page.getByText(/Producto creado y oculto/)).toBeVisible();
  const [, productId] = path.split('/');

  // La ficha del panel muestra la foto guardada, y la foto es cuadrada
  await page.goto(`/admin/productos/${productId}`);
  const image = page.getByRole('img', { name: 'Foto del producto' });
  await expect(image).toHaveAttribute('src', new RegExp(`${path.replace(/\./g, '\\.')}$`));
  const stored = await inspectStoredPhoto(page, (await image.getAttribute('src'))!);
  testInfo.annotations.push({ type: 'foto', description: JSON.stringify(stored) });
  expect(stored.width).toBe(stored.height);
  expect(stored.width).toBe(expected.side);
  expect(stored.bytes).toBeLessThanOrEqual(2 * 1024 * 1024);
  expect(['image/webp', 'image/png', 'image/jpeg']).toContain(stored.type);
  if (testInfo.project.name === 'chromium') expect(stored.type).toBe('image/webp');
  expect(stored.cornerAlpha).toBe(expected.transparentCorner ? 0 : 255);
  expect(stored.centerAlpha).toBe(255);

  // Borrar el producto de prueba y su foto
  expect(await deleteLeftoverTestProducts(credentials!, prefix)).toBe(1);
});
