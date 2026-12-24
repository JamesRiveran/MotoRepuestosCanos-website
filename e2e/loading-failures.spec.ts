import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

/**
 * Ningún skeleton se queda para siempre (AV3, pedido del usuario del 24-dic): si Supabase falla o
 * no responde, cada zona termina en datos, en su estado vacío o en su error con «Reintentar». Cada
 * pedido tiene 10 s como máximo (REQUEST_TIMEOUT_MS) y un solo reintento (el de TanStack): sin
 * respuesta, el error llega a los ~21 s.
 */

const SUPABASE = /supabase\.co\/rest\//;
// Un id con la forma de uno real: con Supabase caído, la ficha no llega a saber si existe
const PRODUCT = '/productos/00000000-0000-4000-8000-000000000000';

async function expectNoSkeleton(page: Page, timeout: number) {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout });
  await expect(page.locator('[data-skeleton]')).toHaveCount(0);
}

test.describe('si Supabase falla', () => {
  test.beforeEach(async ({ page }) => {
    await page.route(SUPABASE, (route) => route.abort('failed'));
  });

  test('el inicio termina sin skeleton', async ({ page }) => {
    await page.goto('/');
    await expectNoSkeleton(page, 10_000);
  });

  test('el catálogo muestra el error y «Reintentar» recupera productos y categorías', async ({
    page,
  }, testInfo) => {
    await page.goto('/productos');
    await expectNoSkeleton(page, 10_000);
    const retry = page.getByRole('button', { name: 'Reintentar' });
    await expect(retry).toBeVisible();
    // Vuelve la conexión
    await page.unroute(SUPABASE);
    await retry.click();
    await expect(page.getByText(/^\d[\d\s.]* productos?$/).first()).toBeVisible({
      timeout: 15_000,
    });
    // Las categorías también volvieron (en el celular están en el panel de filtros)
    if (testInfo.project.name === 'chromium' || testInfo.project.name === 'firefox') {
      await expect(
        page
          .getByRole('complementary', { name: 'Filtros' })
          .getByRole('link', { name: /Cascos/ })
          .first(),
      ).toBeVisible();
    }
  });

  test('la ficha muestra el error con «Reintentar»', async ({ page }) => {
    await page.goto(PRODUCT);
    await expectNoSkeleton(page, 10_000);
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
  });
});

test.describe('si Supabase no responde', () => {
  // Esperas largas (~21 s por zona): solo en un proyecto
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'solo en Chromium de escritorio',
  );
  test.setTimeout(60_000);

  test.beforeEach(async ({ page }) => {
    // Nunca se responde: el pedido queda abierto hasta que el sitio lo cancela
    await page.route(SUPABASE, () => undefined);
  });

  for (const [name, path, retry] of [
    ['el inicio', '/', false],
    ['el catálogo', '/productos', true],
    ['la ficha', PRODUCT, true],
  ] as const) {
    test(`${name} termina sin skeleton`, async ({ page }) => {
      await page.goto(path);
      await expectNoSkeleton(page, 35_000);
      if (retry) await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
    });
  }
});
