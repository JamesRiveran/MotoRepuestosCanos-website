import type { Page, Route } from '@playwright/test';
import { expect, test } from './support/test';
import { firstCatalogProduct } from './support/catalog';
import { blockWhatsApp } from './support/public-rules';

const CATEGORIES = /\/rest\/v1\/categories\b/;

/** Anota cada destino con el que «Volver» se llegó a ver (un cuadro alcanza para un toque). */
const recordVisibleBack = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { visibleBack: string[] };
    w.visibleBack = [];
    new MutationObserver(() => {
      const link = document.querySelector<HTMLElement>('[data-back-bar] a');
      if (!link || getComputedStyle(link).visibility === 'hidden') return;
      const href = link.getAttribute('href') ?? '';
      if (w.visibleBack.at(-1) !== href) w.visibleBack.push(href);
    }).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
  });

const visibleBack = (page: Page) =>
  page.evaluate(() => (window as unknown as { visibleBack: string[] }).visibleBack);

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

  // Al presionar, el botón se achica al 97 % (fase 5) y vuelve en 120 ms: se espera a que vuelva.
  // Si la ficha lo hubiera movido de lugar, la caja nunca volvería a coincidir.
  await expect.poll(() => whatsapp.boundingBox()).toEqual(before);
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
  await recordVisibleBack(page);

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
  release();
  await expect(page.locator('main h1').locator('xpath=preceding-sibling::a')).toBeVisible();
  const back = page.getByRole('link', { name: /^Volver a / });
  await expect(back).toBeVisible();

  // El botón se vio con un solo destino, ni un cuadro con otro (antes parpadeaba «Productos»)
  const seen = await visibleBack(page);
  expect(seen).toHaveLength(1);
  await expect(back).toHaveAttribute('href', seen[0]!);
  // Ese destino es la categoría de las migas de pan; o, si la máquina cargada tardó más de 2 s
  // (BACK_PENDING_TIMEOUT_MS), «Productos», que ya no cambia al llegar la categoría
  // Las migas van en la franja «Volver» (AV1, v2.25); en el celular pueden no mostrarse (no caben
  // junto a un «Volver a …» largo), pero siguen en la página
  const crumb = page
    .getByRole('navigation', { name: /migas|ruta/i, includeHidden: true })
    .getByRole('link', { includeHidden: true })
    .last();
  if (seen[0] !== '/productos') expect(seen[0]).toBe(await crumb.getAttribute('href'));
  // La franja no cambió de alto
  expect((await bar.boundingBox())?.height).toBe(barBefore?.height);
});

/*
 * Con mala señal el árbol de categorías puede tardar mucho o fallar: «Volver» no se queda
 * invisible. A los 2 s (BACK_PENDING_TIMEOUT_MS) aparece con el respaldo de la ruta; si la consulta
 * falla, aparece al fallar (a más tardar a los 2 s, con los reintentos).
 */
for (const [caso, slow] of [
  ['las categorías tardan', true],
  ['las categorías fallan', false],
] as const) {
  test(`entrando directo, si ${caso}, «Volver» aparece con «Volver a Productos»`, async ({
    page,
  }) => {
    const product = await firstCatalogProduct(page);
    await page.addInitScript(() => window.localStorage.removeItem('canos-query-public-v1'));
    await recordVisibleBack(page);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(CATEGORIES, async (route: Route) => {
      if (!slow) return route.abort();
      await gate;
      await route.continue();
    });

    await page.goto(product.href);
    const back = page.getByRole('link', { name: 'Volver a Productos' });
    await expect(back).toBeVisible({ timeout: 5_000 });
    await expect(back).toHaveAttribute('href', '/productos');
    if (slow) {
      // Ya visible, no cambia aunque las categorías lleguen después
      release();
      await expect(page.locator('main h1').locator('xpath=preceding-sibling::a')).toBeVisible();
      await expect(back).toHaveAttribute('href', '/productos');
    }
    expect(await visibleBack(page)).toEqual(['/productos']);
  });
}
