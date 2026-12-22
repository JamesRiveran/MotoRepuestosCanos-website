import { expect, test } from './support/test';
import {
  adminCredentials,
  deleteLeftoverTestProducts,
  E2E_SKU_PREFIX,
  MISSING_CREDENTIALS,
  signIn,
} from './support/admin';
import { cartLines } from './support/catalog';
import {
  blockWhatsApp,
  expectNoExemptInMessage,
  expectNoExemptText,
  watchStockRequests,
  whatsappText,
} from './support/public-rules';

/*
 * IVA por producto (requerimientos v2.15 y v2.21), solo en Chromium. Escribe en la base real con el
 * administrador de prueba: crea un producto exento y publicado con SKU «E2E-IVA-…»; el panel lo
 * marca «Exento», y el catálogo, la ficha, el carrito y el mensaje de WhatsApp no llevan ninguna
 * nota de IVA (v2.21: el cliente nunca ve «exento»); luego le cambia la tarifa en el panel y
 * revisa que la revalidación antes de WhatsApp avise el precio nuevo. Al final lo borra.
 */
const credentials = adminCredentials();
test.skip(!credentials, MISSING_CREDENTIALS);
test.describe.configure({ mode: 'serial' });

const SKU_PREFIX = `${E2E_SKU_PREFIX}IVA-`;

test.afterAll(async () => {
  if (credentials) await deleteLeftoverTestProducts(credentials, SKU_PREFIX);
});

test('panel: tarifa 0 (exento) → catálogo, ficha, carrito y WhatsApp → tarifa 10 → revalidación', async ({
  page,
  browser,
}) => {
  const stamp = Date.now();
  const sku = `${SKU_PREFIX}${stamp}`;
  const name = `Producto de prueba E2E ${stamp}`; // lo reconoce TEMPORARY_PRODUCT_NAME (support/catalog.ts)

  // Panel: precio sin IVA 1000 y tarifa 0, con la vista previa del precio final
  await signIn(page, credentials!);
  await page.getByRole('link', { name: 'Nuevo producto' }).click();
  // Exacto: el buscador del listado («Buscar por nombre o SKU») sigue en pantalla un instante
  await page.getByRole('textbox', { name: 'SKU', exact: true }).fill(sku);
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Precio sin IVA (₡)').fill('1000');
  await expect(page.getByLabel('Tarifa de IVA (%)')).toHaveValue('13');
  await expect(page.getByText('El cliente verá: ₡1.130 · IVA incluido')).toBeVisible();
  await page.getByLabel('Tarifa de IVA (%)').fill('0');
  await expect(
    page.getByText('El cliente verá: ₡1.000 (sin nota de IVA por ser exento)'),
  ).toBeVisible();
  await page.getByLabel('Stock').fill('1');
  await page.getByPlaceholder(/Buscar categoría para agregar/).fill('frenos');
  await page
    .getByRole('list', { name: 'Categorías encontradas' })
    .getByRole('button')
    .first()
    .click();
  await page.getByRole('switch', { name: 'Publicar en el catálogo' }).click();
  await page.getByRole('button', { name: 'Guardar producto' }).click();
  await expect(
    page.getByText('Producto creado y publicado: ya aparece en el catálogo.'),
  ).toBeVisible();

  // Listado del panel: columna «IVA»
  await page.getByLabel('Buscar por nombre o SKU').fill(sku);
  const row = page.getByRole('row').filter({ hasText: sku });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Exento');
  await expect(row).toContainText('₡1.000');
  const editHref = await row.getByRole('link', { name: /Editar/ }).getAttribute('href');

  // Visitante: tarjeta, ficha, carrito y WhatsApp con el precio y sin ninguna nota de IVA (v2.21)
  const visitor = await browser.newPage();
  const privateRequests = watchStockRequests(visitor);
  await blockWhatsApp(visitor);
  await visitor.goto(`/productos?q=${sku}`);
  const card = visitor.getByRole('article').filter({ hasText: name });
  await expect(card).toContainText('₡1.000');
  await expect(card).not.toContainText('IVA incluido'); // el SKU «E2E-IVA-…» ya dice «IVA»
  await expectNoExemptText(visitor);
  await card.getByRole('link', { name }).click();
  await expect(visitor.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(visitor.getByRole('main')).toContainText('₡1.000');
  await expect(visitor.getByRole('main')).not.toContainText('IVA incluido');
  await expectNoExemptText(visitor);
  await visitor.goBack();
  await visitor.getByRole('button', { name: `Agregar ${name} al carrito` }).click();
  await expect.poll(async () => (await cartLines(visitor))[0]?.taxRate).toBe(0);

  await visitor.goto('/carrito');
  const cartLine = visitor
    .getByRole('list', { name: 'Productos en el carrito' })
    .getByRole('listitem');
  await expect(cartLine).toContainText('₡1.000 c/u');
  await expect(cartLine).not.toContainText('IVA incluido'); // el SKU «E2E-IVA-…» ya dice «IVA»
  await expectNoExemptText(visitor);
  await expect(visitor.getByText('Precios finales', { exact: true })).toBeVisible();
  await visitor.getByRole('button', { name: /^Consultar disponibilidad/ }).click();
  let conditions = visitor.getByRole('dialog', { name: 'Antes de continuar' });
  let text = whatsappText(
    await conditions.getByRole('link', { name: 'Abrir WhatsApp' }).getAttribute('href'),
  );
  expect(text).toContain('Precio unitario: ₡1.000\n');
  expectNoExemptInMessage(text);
  expect(text).toContain('Total estimado: ₡1.000');
  await conditions.getByRole('button', { name: 'Cancelar' }).click();

  // Panel: la tarifa pasa a 10 → precio final ₡1.100
  await page.goto(editHref!);
  await page.getByLabel('Tarifa de IVA (%)').fill('10');
  await expect(page.getByText('El cliente verá: ₡1.100 · IVA incluido')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page).toHaveURL(/\/admin(\?|$)/);

  // Visitante: la revalidación antes de WhatsApp avisa el precio nuevo y el mensaje lo lleva
  await visitor.reload();
  await visitor.getByRole('button', { name: /^Consultar disponibilidad/ }).click();
  const changes = visitor.getByRole('dialog', { name: 'Actualizamos tu carrito' });
  await expect(changes).toContainText('Antes ₡1.000 → ahora ₡1.100');
  await changes.getByRole('button', { name: 'Continuar' }).click();
  conditions = visitor.getByRole('dialog', { name: 'Antes de continuar' });
  text = whatsappText(
    await conditions.getByRole('link', { name: 'Abrir WhatsApp' }).getAttribute('href'),
  );
  expect(text).toContain('Precio unitario: ₡1.100 (IVA incluido)');
  expect(text).toContain('Total estimado: ₡1.100');
  expect(await cartLines(visitor)).toMatchObject([{ price: 1100, taxRate: 10 }]);
  expect(privateRequests, 'el visitante nunca pide stock ni el precio sin IVA').toEqual([]);
  await visitor.close();

  expect(await deleteLeftoverTestProducts(credentials!, SKU_PREFIX)).toBe(1);
});
