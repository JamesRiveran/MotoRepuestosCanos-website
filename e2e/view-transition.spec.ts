import type { Page } from '@playwright/test';
import { expect, test } from './support/test';
import { productLinks, TEMPORARY_PRODUCT_NAME } from './support/catalog';

/*
 * Transición de la tarjeta a la ficha (rediseño fase 5, requerimientos v2.23): al abrir un producto
 * desde su tarjeta, el recuadro de la foto crece hasta la ficha con View Transitions. Solo al abrir:
 * «Volver» y el «atrás» no se animan. Sin soporte, con motor WebKit o con movimiento reducido, se
 * navega igual.
 */
const NAME = 'product-photo';

type Recorded = {
  /** Elementos con el nombre de la foto cuando empieza la transición (debe ser uno). */
  namedAtStart: number;
  /** Animaciones del recuadro de la foto con duración mayor que cero. */
  photoAnimations: number;
};

/** Registra cada View Transition: cuántos elementos llevan el nombre y qué se anima. */
async function recordViewTransitions(page: Page) {
  await page.addInitScript((name) => {
    const w = window as unknown as { __vt: Recorded[] };
    w.__vt = [];
    const original = document.startViewTransition?.bind(document);
    if (!original) return;
    document.startViewTransition = ((arg: Parameters<typeof original>[0]) => {
      const named = [...document.querySelectorAll('*')].filter(
        (el) => getComputedStyle(el).viewTransitionName === name,
      ).length;
      const entry = { namedAtStart: named, photoAnimations: 0 };
      w.__vt.push(entry);
      const transition = original(arg);
      transition.ready
        .then(() => {
          entry.photoAnimations = document
            .getAnimations()
            .filter(
              (a) =>
                (a.effect as KeyframeEffect | null)?.pseudoElement ===
                  `::view-transition-group(${name})` &&
                Number(a.effect?.getComputedTiming().duration) > 0,
            ).length;
        })
        .catch(() => undefined);
      return transition;
    }) as typeof document.startViewTransition;
  }, NAME);
}

const recorded = (page: Page) =>
  page.evaluate(() => (window as unknown as { __vt: Recorded[] }).__vt);

const supportsViewTransitions = (page: Page) =>
  page.evaluate(() => typeof document.startViewTransition === 'function');

async function openFirstProduct(page: Page) {
  await page.goto('/productos');
  const link = productLinks(page).filter({ hasNotText: TEMPORARY_PRODUCT_NAME }).first();
  await expect(link).toBeVisible();
  const name = (await link.innerText()).trim();
  // En la grilla nadie lleva el nombre antes de tocar
  const namedBefore = await page.evaluate(
    (n) =>
      [...document.querySelectorAll('*')].filter(
        (el) => getComputedStyle(el).viewTransitionName === n,
      ).length,
    NAME,
  );
  expect(namedBefore).toBe(0);
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  await expect(page).toHaveURL(/\/productos\/[0-9a-f-]{36}$/);
}

test('al abrir un producto desde su tarjeta, la foto crece hasta la ficha (o navega igual sin soporte)', async ({
  page,
  browserName,
}) => {
  await recordViewTransitions(page);
  await openFirstProduct(page);
  const transitions = await recorded(page);
  // En WebKit (Safari, iPhone) la transición está apagada: el 23-dic el WebKit de Playwright cerraba
  // la página al pasar del catálogo ordenado por precio a la ficha (ver isWebKitEngine)
  if (browserName === 'webkit' || !(await supportsViewTransitions(page))) {
    expect(transitions).toEqual([]);
    return;
  }
  expect(transitions).toHaveLength(1);
  expect(transitions[0]!.namedAtStart, 'solo la tarjeta tocada lleva el nombre').toBe(1);
  await expect.poll(async () => (await recorded(page))[0]!.photoAnimations).toBe(1);
  // En la ficha, un solo elemento con el nombre: el recuadro de la foto
  const namedInDetail = await page.evaluate(
    (n) =>
      [...document.querySelectorAll('*')].filter(
        (el) => getComputedStyle(el).viewTransitionName === n,
      ).length,
    NAME,
  );
  expect(namedInDetail).toBe(1);
});

test('«Volver» y el «atrás» no se animan', async ({ page }) => {
  await recordViewTransitions(page);
  await openFirstProduct(page);
  const afterOpen = (await recorded(page)).length;

  await page.goBack();
  await expect(page).toHaveURL(/\/productos$/);
  await expect(productLinks(page).first()).toBeVisible();
  expect((await recorded(page)).length).toBe(afterOpen);

  await page.goForward();
  await expect(page).toHaveURL(/\/productos\/[0-9a-f-]{36}$/);
  await page
    .getByRole('link', { name: /^Volver/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/productos/);
  expect((await recorded(page)).length).toBe(afterOpen);
});

test.describe('con movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });

  test('se abre la ficha sin transición', async ({ page }) => {
    await recordViewTransitions(page);
    await openFirstProduct(page);
    expect(await recorded(page)).toEqual([]);
  });
});

// La página no se cae en ninguna parte del recorrido que tumbaba al WebKit de Playwright (23-dic)
test('del catálogo ordenado por precio a la ficha, la página sigue viva', async ({ page }) => {
  let crashed = false;
  page.on('crash', () => (crashed = true));
  await page.goto('/productos?orden=precio-asc');
  const link = productLinks(page).filter({ hasNotText: TEMPORARY_PRODUCT_NAME }).first();
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/productos\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(crashed).toBe(false);
});

/*
 * Interruptor para probar la transición en un iPhone real (23-dic): en WebKit, `?transicion-webkit=1`
 * la enciende solo en esa pestaña (sessionStorage) y `?transicion-webkit=0` la apaga. Se abre el
 * producto desde /productos sin orden: el recorrido que tumbaba al WebKit de Playwright
 * (orden por precio) no se repite aquí.
 */
test('en WebKit, ?transicion-webkit=1 la enciende solo en esa pestaña y =0 la apaga', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'webkit', 'El interruptor solo cambia algo en WebKit');
  await recordViewTransitions(page);

  // Sin el parámetro: apagada
  await openFirstProduct(page);
  expect(await recorded(page)).toEqual([]);

  // Con el parámetro: encendida, también en las páginas siguientes de la pestaña
  await page.goto('/?transicion-webkit=1');
  await openFirstProduct(page);
  const transitions = await recorded(page);
  expect(transitions).toHaveLength(1);
  expect(transitions[0]!.namedAtStart).toBe(1);
  await expect.poll(async () => (await recorded(page))[0]!.photoAnimations).toBe(1);

  // Otra pestaña no lo hereda
  const other = await context.newPage();
  await recordViewTransitions(other);
  await openFirstProduct(other);
  expect(await recorded(other)).toEqual([]);
  await other.close();

  // =0 la vuelve a apagar
  await page.goto('/?transicion-webkit=0');
  await openFirstProduct(page);
  expect(await recorded(page)).toEqual([]);
});
