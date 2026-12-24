import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page, Route } from '@playwright/test';
import { expect, test } from './support/test';
import { firstCatalogProduct, productLinks, TEMPORARY_PRODUCT_NAME } from './support/catalog';

/*
 * Estados de carga con skeleton (requerimientos v2.24). Cada prueba retiene la respuesta de la base
 * para ver el skeleton y la suelta después: el skeleton aparece pasados 200 ms, ocupa el lugar del
 * contenido y, al llegar los datos, las cajas medidas no se mueven. Los datos guardados en la caché
 * se muestran directo, sin skeleton.
 */
const SEARCH = /\/rest\/v1\/rpc\/search_products\b/;
const FACETS = /\/rest\/v1\/rpc\/catalog_facets\b/;
const CATEGORIES = /\/rest\/v1\/categories\b/;
const PRODUCT = /\/rest\/v1\/products\b/;
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Retiene las respuestas que coinciden hasta llamar a la función devuelta. */
async function hold(page: Page, pattern: RegExp) {
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(pattern, async (route: Route) => {
    await gate;
    await route.continue().catch(() => undefined);
  });
  return release;
}

/** Sin la caché guardada del sitio: cada visita pide los datos (si no, no habría skeleton). */
const withoutSavedCache = (page: Page) =>
  page.addInitScript(() => window.localStorage.removeItem('canos-query-public-v1'));

/** Anota si algún skeleton llegó a verse (para la visita con la caché guardada). */
const recordVisibleSkeletons = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { skeletonSeen: boolean };
    w.skeletonSeen = false;
    new MutationObserver(() => {
      if (document.querySelector('[data-skeleton="visible"]')) w.skeletonSeen = true;
    }).observe(document, { subtree: true, childList: true, attributes: true });
  });

/** Suma de los desplazamientos de diseño (solo Chromium informa `layout-shift`). */
const recordLayoutShifts = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { shifts: number };
    w.shifts = 0;
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        })[]) {
          if (!entry.hadRecentInput) w.shifts += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {
      w.shifts = -1;
    }
  });

/**
 * Pone el contador en cero cuando ya cargaron las fuentes: contra un sitio publicado llegan las de
 * Google y el cambio de letra mueve un poco el encabezado y las líneas del skeleton (también sin
 * skeleton). La prueba mide lo que pasa al llegar los datos.
 */
const startCountingShifts = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    (window as unknown as { shifts: number }).shifts = 0;
  });

const layoutShifts = (page: Page) =>
  page.evaluate(() => (window as unknown as { shifts: number }).shifts);

async function box(locator: Locator) {
  const b = await locator.boundingBox();
  expect(b).not.toBeNull();
  return { x: Math.round(b!.x), y: Math.round(b!.y), width: Math.round(b!.width) };
}

async function expectNoAxeViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    `axe en ${label}`,
  ).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await withoutSavedCache(page);
  await recordLayoutShifts(page);
});

test('catálogo: tarjetas, conteo, categorías y filtros con skeleton; al llegar nada salta', async ({
  page,
  browserName,
}) => {
  const releaseSearch = await hold(page, SEARCH);
  const releaseTree = await hold(page, CATEGORIES);
  const releaseFacets = await hold(page, FACETS);
  await page.goto('/productos');

  const grid = page.getByRole('status', { name: 'Cargando productos' });
  await expect(grid).toHaveAttribute('data-skeleton', 'visible');
  await expect(grid).toHaveAttribute('aria-busy', 'true');
  const skeletonPhoto = grid.locator('li').first().locator('span').first();
  const before = { grid: await box(grid.locator('ul')), photo: await box(skeletonPhoto) };
  await expect(page.locator('main h1 + p[data-skeleton="visible"]')).toBeVisible();

  await startCountingShifts(page);
  releaseTree();
  releaseFacets();
  releaseSearch();
  const first = productLinks(page).first();
  await expect(first).toBeVisible();
  await expect(page.locator('[data-skeleton]')).toHaveCount(0);

  const card = page.getByRole('main').locator('article').first();
  expect(
    await box(page.getByRole('main').locator('article').first().locator('..').locator('..')),
  ).toEqual(before.grid);
  expect(await box(card.locator('a').first())).toEqual(before.photo);
  if (browserName === 'chromium') expect(await layoutShifts(page)).toBe(0);
});

test('con los datos en la caché guardada, el catálogo se muestra sin skeleton', async ({
  page,
}) => {
  await page.goto('/productos');
  await expect(productLinks(page).first()).toBeVisible();
  /*
   * La caché pública se guarda en tandas (como mucho una por segundo): la primera puede salir antes
   * de que lleguen las categorías o los filtros, y con ella la otra pestaña sí mostraría un
   * skeleton (pasó en WebKit con dos trabajadores, 24-dic). Se espera a que estén guardadas las tres
   * consultas del catálogo ya resueltas: categorías, filtros y productos.
   */
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const raw = window.localStorage.getItem('canos-query-public-v1');
          if (!raw) return [];
          const saved = JSON.parse(raw) as {
            clientState?: { queries?: { queryKey: unknown[]; state: { status: string } }[] };
          };
          return (saved.clientState?.queries ?? [])
            .filter((query) => query.queryKey[0] === 'catalog' && query.state.status === 'success')
            .map((query) => String(query.queryKey[1]))
            .filter((kind, index, kinds) => kinds.indexOf(kind) === index)
            .sort();
        }),
      { timeout: 10_000 },
    )
    .toEqual(['categories', 'facets', 'search']);
  // Otra pestaña del mismo navegador entra con esa caché (solo la primera la borraba al cargar)
  const fresh = await page.context().newPage();
  await recordVisibleSkeletons(fresh);
  await fresh.goto('/productos');
  await expect(productLinks(fresh).first()).toBeVisible();
  expect(
    await fresh.evaluate(() => (window as unknown as { skeletonSeen: boolean }).skeletonSeen),
  ).toBe(false);
});

test('ficha: migas, foto, datos y compra con skeleton; la foto no se mueve al llegar', async ({
  page,
  browserName,
}) => {
  const product = await firstCatalogProduct(page);
  const release = await hold(page, PRODUCT);
  await page.goto(product.href);

  const zone = page.getByRole('status', { name: 'Cargando producto' });
  await expect(zone).toHaveAttribute('data-skeleton', 'visible');
  const photo = zone.locator('span[style*="view-transition-name"]');
  const before = await box(photo);

  await startCountingShifts(page);
  release();
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  await expect(zone).toHaveCount(0);
  const finalPhoto = page.getByRole('main').locator('[style*="view-transition-name"]');
  expect(await box(finalPhoto)).toEqual(before);
  if (browserName === 'chromium') expect(await layoutShifts(page)).toBe(0);
});

test('inicio: «Recién agregados» ocupa su lugar mientras carga', async ({ page }) => {
  const release = await hold(page, SEARCH);
  await page.goto('/');
  // Primero los mosaicos de las secciones (arriba): un nombre en dos líneas alarga su fila
  await expect(
    page.locator('section[aria-labelledby="secciones-titulo"] ul a').first(),
  ).toBeVisible();
  const section = page.locator('section[aria-labelledby="recientes-titulo"]');
  await expect(section.getByRole('status', { name: 'Cargando productos' })).toHaveAttribute(
    'data-skeleton',
    'visible',
  );
  const heading = await box(section.getByRole('heading', { name: 'Recién agregados' }));
  const grid = await box(section.locator('ul').first());
  release();
  await expect(section.locator('article').first()).toBeVisible();
  expect(await box(section.getByRole('heading', { name: 'Recién agregados' }))).toEqual(heading);
  expect(await box(section.locator('ul').first())).toEqual(grid);
});

test('lupa: filas skeleton con el aviso «Buscando productos»', async ({ page }) => {
  await page.goto('/');
  const release = await hold(page, SEARCH);
  await page.getByRole('banner').getByRole('button', { name: 'Buscar productos' }).click();
  await page.getByRole('searchbox', { name: 'Buscar productos' }).fill('casco');
  await expect(page.getByRole('status', { name: 'Buscando productos' })).toHaveAttribute(
    'data-skeleton',
    'visible',
  );
  release();
  await expect(page.getByRole('status', { name: 'Buscando productos' })).toHaveCount(0);
});

test('con movimiento reducido, el skeleton no se anima', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const release = await hold(page, SEARCH);
  await page.goto('/productos');
  const zone = page.getByRole('status', { name: 'Cargando productos' });
  await expect(zone).toHaveAttribute('data-skeleton', 'visible');
  const piece = zone.locator('li span').first();
  expect(await piece.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  release();
});

for (const theme of ['light', 'dark'] as const) {
  test.describe(`axe con el skeleton en pantalla (${theme === 'light' ? 'claro' : 'oscuro'})`, () => {
    test.use({ colorScheme: theme });

    test('catálogo y ficha cargando', async ({ page }) => {
      const product = await firstCatalogProduct(page);
      const releaseSearch = await hold(page, SEARCH);
      await page.goto('/productos');
      await expect(page.getByRole('status', { name: 'Cargando productos' })).toHaveAttribute(
        'data-skeleton',
        'visible',
      );
      await expectNoAxeViolations(page, 'catálogo cargando');
      releaseSearch();
      await expect(
        productLinks(page).filter({ hasNotText: TEMPORARY_PRODUCT_NAME }).first(),
      ).toBeVisible();

      const releaseProduct = await hold(page, PRODUCT);
      await page.goto(product.href);
      await expect(page.getByRole('status', { name: 'Cargando producto' })).toHaveAttribute(
        'data-skeleton',
        'visible',
      );
      await expectNoAxeViolations(page, 'ficha cargando');
      releaseProduct();
    });
  });
}
