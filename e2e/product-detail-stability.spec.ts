import type { Route } from '@playwright/test';
import { expect, test } from './support/test';
import { firstCatalogProduct } from './support/catalog';
import { blockWhatsApp } from './support/public-rules';

const CATEGORIES = /\/rest\/v1\/categories\b/;

/*
 * La ficha recibe sus categorías después del producto. Antes, al llegar aparecía el antetítulo
 * con la categoría y todo bajaba una línea: un toque en «Consultar este repuesto por WhatsApp»
 * entre presionar y soltar no abría el aviso (fallaba a ratos en Firefox y WebKit, 22-dic).
 */
test('la ficha no mueve sus botones cuando llegan las categorías', async ({ page }) => {
  await blockWhatsApp(page);
  const product = await firstCatalogProduct(page);
  // Sin el árbol guardado del catálogo: la ficha tiene que pedirlo. Se borra al cargar la ficha,
  // antes que el sitio: borrarlo desde el catálogo no basta, porque el catálogo vuelve a guardar
  // la caché al salir (pasaba a ratos en Firefox, 22-dic)
  await page.addInitScript(() => window.localStorage.removeItem('canos-query-public-v1'));

  let requested = 0;
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(CATEGORIES, async (route: Route) => {
    requested += 1;
    await gate;
    await route.continue();
  });

  await page.goto(product.href);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  await expect.poll(() => requested).toBeGreaterThan(0);

  const whatsapp = page.getByRole('button', { name: 'Consultar este repuesto por WhatsApp' });
  // Se presiona el botón, llegan las categorías y se suelta: debe contar como un clic
  await whatsapp.hover();
  const before = await whatsapp.boundingBox();
  await page.mouse.down();
  release();
  // El antetítulo ya tiene la categoría (en la ficha sin la corrección, aquí todo bajaba)
  await expect(page.locator('main h1').locator('xpath=preceding-sibling::a')).toBeVisible();
  await page.mouse.up();

  expect(await whatsapp.boundingBox()).toEqual(before);
  await expect(page.getByRole('dialog', { name: 'Antes de continuar' })).toBeVisible();
});

/*
 * Entrando directo, «Volver» decía «Volver a Productos» y, al llegar las categorías, cambiaba a
 * «Volver a <categoría>»: un toque en ese momento llevaba a otro lado (fallaba a ratos en WebKit,
 * 22-dic). Ahora el botón guarda su lugar sin verse hasta saber su destino.
 */
test('entrando directo, «Volver» de la ficha no cambia de destino', async ({ page }) => {
  const product = await firstCatalogProduct(page);
  await page.addInitScript(() => window.localStorage.removeItem('canos-query-public-v1'));

  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(CATEGORIES, async (route: Route) => {
    await gate;
    await route.continue();
  });

  await page.goto(product.href);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  const bar = page.locator('[data-back-bar]');
  const barBefore = await bar.boundingBox();
  // Sin destino todavía: ningún «Volver a …» que se pueda tocar
  await expect(page.getByRole('link', { name: /^Volver a / })).toHaveCount(0);

  release();
  const back = page.getByRole('link', { name: /^Volver a / });
  await expect(back).toBeVisible();
  // El destino es la categoría de las migas de pan, y la franja no cambió de alto
  const crumb = page
    .getByRole('navigation', { name: /migas|ruta/i })
    .getByRole('link')
    .last();
  await expect(back).toHaveAttribute('href', (await crumb.getAttribute('href'))!);
  expect((await bar.boundingBox())?.height).toBe(barBefore?.height);
});
