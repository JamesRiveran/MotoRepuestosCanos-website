import type { Page } from '@playwright/test';
import { expect, test } from './support/test';

/** Modo claro y oscuro (RF-51). */

const themeOf = (page: Page) => page.evaluate(() => document.documentElement.dataset.theme);
const logoSrc = (page: Page) =>
  page
    .getByRole('banner')
    .getByRole('link', { name: /ir al inicio/ })
    .locator('img')
    .getAttribute('src');
const themeColors = (page: Page) =>
  page
    .locator('meta[name="theme-color"]')
    .evaluateAll((metas) => metas.map((meta) => meta.getAttribute('content')));

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`sistema en ${scheme === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme: scheme });

    test('sin elección guardada sigue al sistema, con su logo y su theme-color', async ({
      page,
    }) => {
      await page.goto('/');
      expect(await themeOf(page)).toBe(scheme);
      expect(await logoSrc(page)).toBe(
        scheme === 'light' ? '/logo-canos-claro.webp' : '/logo-canos-oscuro.webp',
      );
      const color = scheme === 'light' ? '#fdfdfd' : '#040302';
      expect(await themeColors(page)).toEqual([color, color]);
    });
  });
}

test.describe('elección del visitante', () => {
  test.use({ colorScheme: 'light' });

  test('el botón cambia el tema, el logo y el color de la barra, y se recuerda al recargar', async ({
    page,
    browserName,
  }) => {
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: 'Cambiar a modo oscuro' }).click();
    expect(await themeOf(page)).toBe('dark');
    expect(await logoSrc(page)).toBe('/logo-canos-oscuro.webp');
    expect(await themeColors(page)).toEqual(['#040302', '#040302']);
    // El foco sigue en el botón (Safari no enfoca los botones al hacer clic)
    if (browserName !== 'webkit') {
      await expect(
        page.getByRole('banner').getByRole('button', { name: 'Cambiar a modo claro' }),
      ).toBeFocused();
    }

    await page.reload();
    expect(await themeOf(page)).toBe('dark');
    // La elección gana a la preferencia del sistema
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await themeOf(page)).toBe('dark');
  });

  test('sin parpadeo: el tema ya está puesto antes de que cargue la hoja de estilos', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('canos-theme', 'dark');
      // Registra el tema que hay cuando el navegador encuentra el primer <link rel="stylesheet">
      new MutationObserver((_, observer) => {
        if (document.querySelector('link[rel="stylesheet"]')) {
          (window as unknown as { themeAtCss: string | undefined }).themeAtCss =
            document.documentElement.dataset.theme;
          observer.disconnect();
        }
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto('/productos');
    const atCss = await page.evaluate(
      () => (window as unknown as { themeAtCss: string | undefined }).themeAtCss,
    );
    expect(atCss).toBe('dark');
  });

  test('si localStorage está bloqueado, el botón cambia el tema igual', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw new Error('bloqueado');
      };
      Storage.prototype.setItem = () => {
        throw new Error('bloqueado');
      };
    });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    expect(await themeOf(page)).toBe('light');
    await page.getByRole('banner').getByRole('button', { name: 'Cambiar a modo oscuro' }).click();
    expect(await themeOf(page)).toBe('dark');
    expect(errors).toEqual([]);
  });

  test('el menú móvil también ofrece el cambio de tema', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: 'Abrir menú' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cambiar a modo oscuro' }).click();
    expect(await themeOf(page)).toBe('dark');
  });
});
