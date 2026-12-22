import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/test';

/**
 * Íconos de redes en plateado con destello (requerimientos v2.18): franja superior y menú móvil.
 * El destello corre en un ciclo sin fin (excepción a WCAG 2.2.2 aprobada por el negocio), se
 * pausa con la pestaña oculta y no existe con movimiento reducido. El pie no lo lleva. Llega 4 s
 * después de la carga (antes, el ícono normal): las pruebas esperan a que aparezca.
 */

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const topBarSocial = (page: Page) =>
  page.getByRole('banner').getByRole('list', { name: 'Redes sociales' }).first();

/** Estado de las animaciones del ciclo del destello dentro de una lista. */
const cycleAnimations = (list: Locator) =>
  list.evaluate((element) =>
    element
      .getAnimations({ subtree: true })
      .filter((animation) => (animation as CSSAnimation).animationName?.includes('cycle'))
      .map((animation) => ({
        state: animation.playState,
        iterations: animation.effect?.getComputedTiming().iterations ?? null,
      })),
  );

/** El plateado y el destello llegan 4 s después de `load` (más la espera a que el navegador quede libre). */
const SHINE_TIMEOUT = 12_000;
const waitForShine = (list: Locator) =>
  expect(list.getByTestId('social-shine-loop')).toHaveCount(3, { timeout: SHINE_TIMEOUT });

async function setVisibility(page: Page, state: 'hidden' | 'visible') {
  await page.evaluate((next) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => next });
    document.dispatchEvent(new Event('visibilitychange'));
  }, state);
}

test('al cargar, el ícono normal; el destello llega después sin mover nada', async ({ page }) => {
  await page.goto('/');
  const list = topBarSocial(page);
  await expect(list).toBeVisible();
  await expect(list.getByTestId(/social-shine/)).toHaveCount(0);
  const before = await list.getByRole('link', { name: 'Facebook' }).boundingBox();
  expect(before?.width).toBe(44);

  await waitForShine(list);
  expect(await list.getByRole('link', { name: 'Facebook' }).boundingBox()).toEqual(before);
  const layoutShift = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((entries) => {
          for (const entry of entries.getEntries() as Array<PerformanceEntry & { value: number }>) {
            total += entry.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve(total), 100);
      }),
  );
  expect(layoutShift).toBeLessThan(0.01);
});

test('la franja sigue de 36 px y cada red tiene 44 × 44 px, nombre y destello en ciclo', async ({
  page,
}) => {
  await page.goto('/');
  const list = topBarSocial(page);
  await expect(list).toBeVisible();
  await waitForShine(list);

  const topBar = await page.getByRole('banner').locator('> div').first().boundingBox();
  expect(topBar?.height).toBe(36);

  for (const name of ['Facebook', 'Instagram', 'TikTok']) {
    const box = await list.getByRole('link', { name }).boundingBox();
    expect(box?.width).toBe(44);
    expect(box?.height).toBe(44);
  }

  // Dos animaciones por cada forma (recorrido y brillo) más el brillo de cada ícono: todas sin fin
  const animations = await cycleAnimations(list);
  expect(animations.length).toBeGreaterThanOrEqual(6);
  for (const animation of animations) {
    expect(animation.iterations).toBe(Infinity);
    expect(animation.state).toBe('running');
  }
});

test('se pausa mientras la pestaña no se ve y sigue al volver', async ({ page }) => {
  await page.goto('/');
  const list = topBarSocial(page);
  await waitForShine(list);

  await setVisibility(page, 'hidden');
  await expect
    .poll(async () => (await cycleAnimations(list)).map((a) => a.state))
    .not.toContain('running');

  await setVisibility(page, 'visible');
  await expect
    .poll(async () => (await cycleAnimations(list)).map((a) => a.state))
    .not.toContain('paused');
});

test.describe('con movimiento reducido', () => {
  test.use({ reducedMotion: 'reduce' });

  test('no hay destello: solo el ícono plateado', async ({ page }) => {
    await page.goto('/');
    const list = topBarSocial(page);
    await waitForShine(list);
    expect(await cycleAnimations(list)).toEqual([]);
    for (const shine of await list.getByTestId(/social-shine/).all()) {
      await expect(shine).toBeHidden();
    }
  });
});

test('el pie conserva sus redes sin destello', async ({ page }) => {
  await page.goto('/');
  const footerSocial = page.getByRole('contentinfo').getByRole('list', { name: 'Redes sociales' });
  await expect(footerSocial).toBeVisible();
  await expect(footerSocial.getByTestId(/social-shine/)).toHaveCount(0);
});

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`tema ${scheme === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme: scheme });

    test('axe sin violaciones en la franja y en el menú móvil', async ({ page, isMobile }) => {
      await page.goto('/');
      await waitForShine(topBarSocial(page));
      if (isMobile) {
        await page.getByRole('button', { name: 'Abrir menú' }).click();
        const menuSocial = page.getByRole('dialog').getByRole('list', { name: 'Redes sociales' });
        await expect(menuSocial).toBeVisible();
        await expect(menuSocial.getByTestId('social-shine-loop')).toHaveCount(3);
      }
      const { violations } = await new AxeBuilder({ page })
        .include(isMobile ? '[role="dialog"]' : 'header')
        .withTags(WCAG)
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  });
}
