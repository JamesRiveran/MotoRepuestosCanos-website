import type { Page } from '@playwright/test';
import { expect, test } from './support/test';
import {
  adminCredentials,
  deleteLeftoverTestProducts,
  E2E_SKU_PREFIX,
  MISSING_CREDENTIALS,
  signIn,
} from './support/admin';
import { keepBackground, pickTestPhoto } from './support/photo';
import { readPhoto, setupPhotoStorage, waitForPhotoUpload } from './support/photo-storage';

/*
 * Fotos en R2 (18-dic): subir guarda la foto y su miniatura de 400 px; reemplazarla borra las dos
 * anteriores; eliminar el producto borra las suyas. Escribe en la base real con el administrador
 * de prueba (SKU «E2E-R2-…», oculto) y solo en Chromium (playwright.config.ts ignora
 * admin-products en los demás). Contra el build local /api/fotos se simula (photo-storage.ts);
 * contra el dominio usa el Worker y el bucket reales.
 */
const credentials = adminCredentials();
test.skip(!credentials, MISSING_CREDENTIALS);

const SKU_PREFIX = `${E2E_SKU_PREFIX}R2-`;

test.afterAll(async () => {
  if (credentials) await deleteLeftoverTestProducts(credentials, SKU_PREFIX);
});

const imagesOf = (src: string) => ({ full: src, thumb: src.replace(/(\.[a-z]+)$/, '-400$1') });

/** Elige una foto, la encuadra sin cambios, guarda y devuelve la URL de la foto guardada. */
async function choosePhotoAndSave(page: Page, button: string, saved: RegExp) {
  await pickTestPhoto(page, 900, 600);
  await keepBackground(page);
  const cropper = page.getByRole('dialog', { name: 'Encuadra la foto' });
  await cropper.getByRole('button', { name: 'Usar esta foto' }).click();
  await expect(cropper).toBeHidden();
  const upload = waitForPhotoUpload(page);
  await page.getByRole('button', { name: button }).click();
  const path = await upload;
  await expect(page.getByText(saved)).toBeVisible({ timeout: 30_000 });
  return path;
}

async function photoSrc(page: Page, productId: string, path: string) {
  await page.goto(`/admin/productos/${productId}`);
  const image = page.getByRole('img', { name: 'Foto del producto' });
  await expect(image).toHaveAttribute('src', new RegExp(`${path.replace(/\./g, '\\.')}$`));
  return (await image.getAttribute('src'))!;
}

async function expectStored(page: Page, src: string, stored: boolean) {
  for (const url of Object.values(imagesOf(src))) {
    // Lo que hay en R2, no la copia en la caché de Cloudflare (una foto borrada sigue ahí)
    const { status } = await readPhoto(page, url, { fromBucket: true });
    if (stored) expect(status, url).toBe(200);
    else expect(status, url).not.toBe(200);
  }
}

test('panel: subir guarda foto y miniatura; reemplazar y eliminar borran las anteriores', async ({
  page,
}) => {
  const sku = `${SKU_PREFIX}${Date.now()}`;
  const name = `Producto de prueba E2E fotos ${sku}`;
  await setupPhotoStorage(page);
  await signIn(page, credentials!);

  // Crear con foto: se guardan la grande y la miniatura
  await page.goto('/admin/productos/nuevo');
  // Exacto: el buscador del listado («Buscar por nombre o SKU») sigue en pantalla un instante
  await page.getByRole('textbox', { name: 'SKU', exact: true }).fill(sku);
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Precio sin IVA (₡)').fill('1234');
  await page.getByLabel('Stock').fill('1');
  await page.getByPlaceholder(/Buscar categoría para agregar/).fill('frenos');
  await page
    .getByRole('list', { name: 'Categorías encontradas' })
    .getByRole('button')
    .first()
    .click();
  const first = await choosePhotoAndSave(page, 'Guardar producto', /Producto creado y oculto/);
  const productId = first.split('/')[1]!;
  const firstSrc = await photoSrc(page, productId, first);
  await expectStored(page, firstSrc, true);
  const thumb = await readPhoto(page, imagesOf(firstSrc).thumb);
  expect(thumb.body.length).toBeLessThan((await readPhoto(page, firstSrc)).body.length);

  // Reemplazar: nombre nuevo, y la foto anterior (con su miniatura) se borra
  const second = await choosePhotoAndSave(page, 'Guardar cambios', /Cambios guardados/);
  expect(second).not.toBe(first);
  const secondSrc = await photoSrc(page, productId, second);
  await expectStored(page, secondSrc, true);
  await expectStored(page, firstSrc, false);

  // Eliminar el producto: sus fotos se borran
  await page.goto('/admin');
  await page.getByLabel('Buscar por nombre o SKU').fill(sku);
  const row = page.getByRole('row').filter({ hasText: sku });
  await row.getByRole('button', { name: `Eliminar ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: '¿Eliminar este producto?' });
  await dialog.getByRole('button', { name: 'Sí, eliminar' }).click();
  await expect(page.getByText('Producto eliminado.')).toBeVisible();
  await expectStored(page, secondSrc, false);
  expect(await deleteLeftoverTestProducts(credentials!, SKU_PREFIX)).toBe(0);
});
