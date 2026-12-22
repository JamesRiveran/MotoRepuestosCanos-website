import { expect, test } from './support/test';
import { cartLines, firstCatalogProduct, productLinks } from './support/catalog';
import {
  blockWhatsApp,
  expectNoExemptInMessage,
  expectNoExemptText,
  expectNoSentClaim,
  expectNoStockText,
  watchStockRequests,
  whatsappText,
} from './support/public-rules';

/** Producto inventado para la revalidación: no existe en la base, así que se debe quitar. */
const GHOST = {
  productId: '00000000-0000-4000-8000-000000000000',
  sku: 'E2E-NO-EXISTE',
  name: 'Producto que ya no está (prueba)',
  price: 1000,
  taxRate: 13,
  imageUrl: null,
  quantity: 1,
};

test('buscar → agregar → modificar → revalidar → WhatsApp', async ({ page }) => {
  const stockRequests = watchStockRequests(page);
  await blockWhatsApp(page);
  const product = await firstCatalogProduct(page);

  // Buscar por el nombre desde la lupa del encabezado
  await page.getByRole('banner').getByRole('button', { name: 'Buscar productos' }).click();
  const search = page.getByRole('searchbox', { name: 'Buscar productos' });
  await search.fill(product.name);
  await search.press('Enter');
  await expect(page).toHaveURL(/\/productos\?.*q=/);
  await expect(productLinks(page).filter({ hasText: product.name }).first()).toBeVisible();
  await expectNoStockText(page);
  await expectNoExemptText(page);

  // Agregar desde la tarjeta
  await page
    .getByRole('button', { name: `Agregar ${product.name} al carrito` })
    .first()
    .click();
  await expect(
    page.getByRole('banner').getByRole('link', { name: /^Carrito\s*\(\s*1\s*\)$/ }),
  ).toBeVisible();

  // Modificar la cantidad en el carrito
  await page.goto('/carrito');
  await expect(page.getByRole('heading', { name: 'Tu lista de repuestos' })).toBeVisible();
  await page.getByRole('button', { name: 'Aumentar cantidad' }).first().click();
  await expect.poll(async () => (await cartLines(page))[0]?.quantity).toBe(2);
  const [line] = await cartLines(page);
  expect(line?.name).toBe(product.name);
  await expectNoStockText(page);
  await expectNoExemptText(page);

  // Revalidar: un producto que ya no está y un precio viejo en el carrito guardado
  await page.evaluate(
    ({ ghost, stale }) => {
      const key = 'canos-cart-v1';
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
      saved.state.lines = [stale, ghost];
      localStorage.setItem(key, JSON.stringify(saved));
    },
    { ghost: GHOST, stale: { ...line!, price: line!.price + 100 } },
  );
  await page.reload();
  await page.getByRole('button', { name: /^Consultar disponibilidad/ }).click();

  const changes = page.getByRole('dialog', { name: 'Actualizamos tu carrito' });
  await expect(changes).toBeVisible();
  await expect(changes).toContainText(GHOST.name);
  await expect(changes).toContainText('Ya no está en el catálogo; lo quitamos de tu carrito.');
  await expect(changes).toContainText(product.name);
  await expect(changes).toContainText(/Antes ₡[\d.]+ → ahora ₡[\d.]+/);
  await expectNoStockText(page);
  await expectNoExemptText(page);
  await changes.getByRole('button', { name: 'Continuar' }).click();

  // Aviso de condiciones (RF-21) y enlace con el mensaje de la sección 9.1
  const conditions = page.getByRole('dialog', { name: 'Antes de continuar' });
  await expect(conditions).toBeVisible();
  const link = conditions.getByRole('link', { name: 'Abrir WhatsApp' });
  const text = whatsappText(await link.getAttribute('href'));
  expect(text).toContain('¡Hola, Motorepuestos Canos!');
  expect(text).toContain(
    'Me gustaría solicitar información y confirmar la disponibilidad de los siguientes productos:',
  );
  expect(text).toContain(`1. ${product.name}`);
  expect(text).toContain(`SKU: ${line!.sku}`);
  expect(text).toContain('Cantidad: 2');
  // v2.21: «(IVA incluido)» o, en los exentos, ninguna nota
  expect(text).toMatch(/Precio unitario: ₡[\d.]+( \(IVA incluido\))?\n/);
  expectNoExemptInMessage(text);
  expect(text).toContain('Total estimado: ₡');
  expect(text).toContain('¿Podrían confirmarme la disponibilidad de estos productos?');
  expect(text).not.toContain(GHOST.name);
  expect(text).not.toMatch(/stock|existencia/i);

  // Abrir WhatsApp (simulado): el sitio no dice «solicitud enviada» y conserva el carrito
  const popup = page.waitForEvent('popup');
  await link.click();
  await (await popup).close();
  await expect(page.getByRole('dialog', { name: 'Abrimos WhatsApp con tu mensaje' })).toBeVisible();
  await expectNoSentClaim(page);
  expect(await cartLines(page)).toHaveLength(1);
  expect((await cartLines(page))[0]?.price).toBe(line!.price);

  expect(stockRequests, 'el sitio público no pide stock').toEqual([]);
});

test('consulta individual por WhatsApp desde la ficha, sin tocar el carrito', async ({ page }) => {
  const stockRequests = watchStockRequests(page);
  await blockWhatsApp(page);
  const product = await firstCatalogProduct(page);

  await page.goto(product.href);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  await expectNoStockText(page);
  await expectNoExemptText(page);

  await page
    .getByRole('button', { name: /WhatsApp/ })
    .first()
    .click();
  const conditions = page.getByRole('dialog', { name: 'Antes de continuar' });
  await expect(conditions).toBeVisible();
  await expect(conditions).toContainText(
    'Se abrirá WhatsApp con tu consulta ya escrita; solo tienes que enviarla.',
  );
  const link = conditions.getByRole('link', { name: 'Abrir WhatsApp' });
  const text = whatsappText(await link.getAttribute('href'));
  expect(text.split('\n')).toEqual([
    '¡Hola, Motorepuestos Canos!',
    'Me gustaría consultar información y disponibilidad de este producto:',
    product.name,
    expect.stringMatching(/^SKU: \S+/),
    '¿Podrían brindarme más información y confirmar si lo tienen disponible?',
    'Muchas gracias.',
  ]);

  const popup = page.waitForEvent('popup');
  await link.click();
  await (await popup).close();
  await expect(page.getByRole('dialog', { name: 'Abrimos WhatsApp con tu mensaje' })).toBeVisible();
  await expectNoSentClaim(page);
  expect(await cartLines(page)).toEqual([]);
  expect(stockRequests).toEqual([]);
});

test('el cliente no ve existencias ni «exento» en ninguna pantalla pública', async ({ page }) => {
  // Recorre seis páginas esperando a que la red quede quieta: con varios navegadores a la vez tarda
  test.slow();
  const stockRequests = watchStockRequests(page);
  const product = await firstCatalogProduct(page);
  for (const path of ['/', '/productos', product.href, '/nosotros', '/contacto', '/no-existe']) {
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expectNoStockText(page);
    await expectNoExemptText(page);
  }
  // Ficha con el producto en el carrito
  await page.goto(product.href);
  await page
    .getByRole('button', { name: /Agregar al carrito/ })
    .first()
    .click();
  await page.goto('/carrito');
  await expect(page.getByRole('heading', { name: 'Tu lista de repuestos' })).toBeVisible();
  await expectNoStockText(page);
  await expectNoExemptText(page);
  expect(stockRequests).toEqual([]);
});
