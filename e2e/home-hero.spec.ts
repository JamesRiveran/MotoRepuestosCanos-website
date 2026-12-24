import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './support/test';
import { touchDrag } from './support/touch';

/**
 * Inicio de la auditoría visual AV2 (requerimientos v2.25): carrusel con foto en un riel con
 * scroll-snap (se desliza con el dedo y conserva play/pausa y flechas), la foto del primer slide
 * como LCP (anunciada en index.html, prioridad alta) y las otras recién después de la carga, y el
 * contacto del inicio con la foto del local.
 */

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const carousel = (page: Page) => page.getByRole('region', { name: 'Mensajes principales' });
/*
 * Se espera a que el inicio termine de cargar (sin zonas aria-busy) antes de buscar por roles: el
 * Firefox de Playwright se cae («Page crashed») si se consulta mientras llegan los datos, como en
 * accessibility.spec.ts.
 */
async function openHome(page: Page) {
  await page.goto('/');
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
}

const currentSlide = (page: Page) => carousel(page).locator('[role="group"]:not([inert])');

test('la foto del primer slide se anuncia en index.html y se pide con prioridad alta', async ({
  page,
}) => {
  await openHome(page);
  // Un anuncio por versión (AV3): la centrada en pantallas angostas y la del mosaico en las anchas
  const preloads = page.locator(
    'link[rel="preload"][as="image"][imagesrcset*="equipo-del-motociclista"]',
  );
  await expect(preloads).toHaveCount(2);
  await expect(preloads.nth(0)).toHaveAttribute('media', '(max-width: 1023px)');
  await expect(preloads.nth(0)).toHaveAttribute('imagesrcset', /\/inicio\/carrusel\//);
  await expect(preloads.nth(1)).toHaveAttribute('media', '(min-width: 1024px)');
  await expect(preloads.nth(1)).toHaveAttribute('imagesrcset', /\/inicio\/secciones\//);
  for (const preload of await preloads.all()) {
    await expect(preload).toHaveAttribute('fetchpriority', 'high');
  }
  const first = currentSlide(page).locator('img');
  await expect(first).toHaveAttribute('fetchpriority', 'high');
  const narrow = (page.viewportSize()?.width ?? 0) < 1024;
  await expect
    .poll(() => first.evaluate((img: HTMLImageElement) => img.currentSrc))
    .toContain(narrow ? '/inicio/carrusel/' : '/inicio/secciones/');
  // El navegador eligió la misma versión que anunció el preload: una sola descarga
  const requested = await first.evaluate((img: HTMLImageElement) => img.currentSrc);
  const preloaded = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((name) => name.includes('equipo-del-motociclista')),
  );
  expect(preloaded).toEqual([requested]);
  // Las otras dos fotos llegan después de la carga (no compiten con el LCP)
  await expect(carousel(page).locator('img')).toHaveCount(3, { timeout: 10_000 });
});

test('las flechas, los puntos y la pausa mueven el riel; los slides ocultos quedan inertes', async ({
  page,
}) => {
  await openHome(page);
  await expect(currentSlide(page)).toHaveAccessibleName('1 de 3');
  await carousel(page)
    .getByRole('button', { name: /Pausar carrusel|Reanudar carrusel/ })
    .click();
  await carousel(page).getByRole('button', { name: 'Mensaje siguiente' }).click();
  await expect(currentSlide(page)).toHaveAccessibleName('2 de 3');
  await expect(currentSlide(page).getByRole('heading', { level: 2 })).toBeInViewport();
  await carousel(page).getByRole('button', { name: 'Ir al mensaje 3' }).click();
  await expect(currentSlide(page)).toHaveAccessibleName('3 de 3');
  await expect(carousel(page).getByRole('button', { name: 'Ir al mensaje 3' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  // Solo el slide a la vista se puede enfocar
  await expect(carousel(page).locator('[role="group"][inert]')).toHaveCount(2);
  // El riel no ensancha la página
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('en el celular el carrusel se desliza con el dedo', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'movil', 'toques reales solo en el proyecto Pixel 7');
  await openHome(page);
  await carousel(page)
    .getByRole('button', { name: /Pausar carrusel|Reanudar carrusel/ })
    .click();
  const box = (await carousel(page).locator('h2').first().boundingBox())!;
  const y = box.y + box.height / 2;
  await touchDrag(page, { x: 360, y }, { x: 60, y }, 12, 16, 100);
  await expect(currentSlide(page)).toHaveAccessibleName('2 de 3');
  await expect(carousel(page).getByRole('button', { name: 'Ir al mensaje 2' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await touchDrag(page, { x: 60, y }, { x: 360, y }, 12, 16, 100);
  await expect(currentSlide(page)).toHaveAccessibleName('1 de 3');
});

test('con movimiento reducido el carrusel no avanza solo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHome(page);
  await expect(carousel(page).getByRole('button', { name: 'Reanudar carrusel' })).toBeVisible();
  await page.waitForTimeout(8_000);
  await expect(currentSlide(page)).toHaveAccessibleName('1 de 3');
});

test('el contacto del inicio lleva la foto del local con «Cómo llegar» y sin mapa', async ({
  page,
}) => {
  await openHome(page);
  const contact = page.locator('[aria-labelledby="contacto-titulo"]');
  const figure = contact.locator('figure');
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator('img')).toHaveJSProperty('complete', true);
  await expect(figure.getByRole('link', { name: 'Cómo llegar' })).toBeVisible();
  await expect(contact.locator('iframe')).toHaveCount(0);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`tema ${colorScheme === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme });

    test('axe: carrusel en cada slide y contacto del inicio', async ({ page, browserName }) => {
      // El Firefox de Playwright se cae al analizar con axe después de mover el carrusel (como en
      // accessibility.spec.ts con el diálogo del carrito); el inicio completo sí se analiza en
      // Firefox en accessibility.spec.ts
      test.skip(browserName === 'firefox', 'Firefox de Playwright se cae con axe aquí');
      await openHome(page);
      await carousel(page)
        .getByRole('button', { name: /Pausar carrusel|Reanudar carrusel/ })
        .click();
      for (const position of [1, 2, 3]) {
        await carousel(page)
          .getByRole('button', { name: `Ir al mensaje ${position}` })
          .click();
        await expect(currentSlide(page)).toHaveAccessibleName(`${position} de 3`);
        const results = await new AxeBuilder({ page })
          .include('[aria-label="Mensajes principales"]')
          .withTags(WCAG)
          .analyze();
        expect(results.violations, `slide ${position}`).toEqual([]);
      }
      const contact = await new AxeBuilder({ page })
        .include('[aria-labelledby="contacto-titulo"]')
        .withTags(WCAG)
        .analyze();
      expect(contact.violations).toEqual([]);
    });
  });
}
