import { expect, test } from './support/test';
import {
  adminCredentials,
  deleteLeftoverTestProducts,
  E2E_SKU_PREFIX,
  MISSING_CREDENTIALS,
  signIn,
} from './support/admin';
import { expectNoStockText } from './support/public-rules';

/*
 * Escribe en la base real con el administrador de prueba: crea un producto con SKU «E2E-…»,
 * lo publica, lo oculta y lo retira. Al final borra cualquier producto «E2E-…» que haya quedado.
 */
const credentials = adminCredentials();
test.skip(!credentials, MISSING_CREDENTIALS);
test.describe.configure({ mode: 'serial' });

/** Prefijo propio: la limpieza no toca los productos que otro archivo de pruebas usa en paralelo. */
const SKU_PREFIX = `${E2E_SKU_PREFIX}PANEL-`;

test.afterAll(async () => {
  if (credentials) await deleteLeftoverTestProducts(credentials, SKU_PREFIX);
});

test('panel: crear (nace oculto) → publicar → catálogo → ocultar → retirar', async ({
  page,
  browser,
}) => {
  const stamp = Date.now();
  const sku = `${SKU_PREFIX}${stamp}`;
  const name = `Producto de prueba E2E ${stamp}`; // lo reconoce TEMPORARY_PRODUCT_NAME (support/catalog.ts)

  await signIn(page, credentials!);

  // Crear: el interruptor arranca apagado y el producto nace oculto (v2.7)
  await page.getByRole('link', { name: 'Nuevo producto' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo producto' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Publicar en el catálogo' })).not.toBeChecked();
  // Exacto: el buscador del listado («Buscar por nombre o SKU») sigue en pantalla un instante
  await page.getByRole('textbox', { name: 'SKU', exact: true }).fill(sku);
  await page.getByLabel('Nombre').fill(name);
  // Precio sin IVA con la tarifa por omisión (13 %): 3824 × 1,13 = 4321,12 → ₡4.321 (v2.15)
  await page.getByLabel('Precio sin IVA (₡)').fill('3824');
  await expect(page.getByText('El cliente verá: ₡4.321 · IVA incluido')).toBeVisible();
  await page.getByLabel('Stock').fill('3');
  await page.getByPlaceholder(/Buscar categoría para agregar/).fill('frenos');
  await page
    .getByRole('list', { name: 'Categorías encontradas' })
    .getByRole('button')
    .first()
    .click();
  await page.getByRole('button', { name: 'Guardar producto' }).click();
  await expect(
    page.getByText('Producto creado y oculto: no aparece en el catálogo hasta que lo publiques.'),
  ).toBeVisible();

  // Encontrarlo en el listado
  await page.getByLabel('Buscar por nombre o SKU').fill(sku);
  const row = page.getByRole('row').filter({ hasText: sku });
  await expect(row).toHaveCount(1);
  const editHref = await row.getByRole('link', { name: /Editar/ }).getAttribute('href');
  const id = editHref?.split('/').pop();
  expect(id).toMatch(/^[0-9a-f-]{36}$/);

  // El visitante (sin sesión) no lo ve mientras está oculto
  // Cada revisión es un visitante nuevo: el catálogo se guarda 15 minutos en el navegador (v2.13)
  let visitor = await browser.newPage();
  const newVisitor = async () => {
    await visitor.close();
    visitor = await browser.newPage();
  };
  await visitor.goto(`/productos/${id}`);
  await expect(
    visitor.getByRole('heading', { name: 'Este producto no está disponible' }),
  ).toBeVisible();

  // Publicar desde el listado
  await row.getByRole('switch', { name: 'Oculto' }).click();
  await expect(row.getByRole('switch', { name: 'Publicado' })).toBeChecked();

  // Verlo en el catálogo público, con precio y sin existencias
  await newVisitor();
  await visitor.goto(`/productos/${id}`);
  await expect(visitor.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(visitor.getByRole('main')).toContainText('₡4.321');
  await expectNoStockText(visitor);
  await visitor.goto(`/productos?q=${sku}`);
  await expect(visitor.getByRole('main').getByRole('link', { name })).toBeVisible();

  // Ocultarlo: deja de verse
  await row.getByRole('switch', { name: 'Publicado' }).click();
  await expect(row.getByRole('switch', { name: 'Oculto' })).not.toBeChecked();
  await newVisitor();
  await visitor.goto(`/productos/${id}`);
  await expect(
    visitor.getByRole('heading', { name: 'Este producto no está disponible' }),
  ).toBeVisible();

  // Retirarlo con confirmación
  await row.getByRole('button', { name: `Eliminar ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: '¿Eliminar este producto?' });
  await dialog.getByRole('button', { name: 'Sí, eliminar' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('row').filter({ hasText: sku })).toHaveCount(0);
  await visitor.close();

  // No queda nada de prueba en la base
  expect(await deleteLeftoverTestProducts(credentials!, SKU_PREFIX)).toBe(0);
});
