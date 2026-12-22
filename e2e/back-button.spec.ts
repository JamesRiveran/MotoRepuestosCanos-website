import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { adminCredentials, MISSING_CREDENTIALS, signIn } from './support/admin';
import { firstCatalogProduct, productLinks } from './support/catalog';
import { expect, test } from './support/test';

/**
 * Botón «Volver» del sitio (RF-52, requerimientos v2.17): entrando directo va al destino de
 * respaldo y lo dice; navegando vuelve a la página anterior con sus filtros y su posición; nunca
 * saca al visitante del sitio. Solo lee: el formulario del panel se abandona sin guardar.
 */

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** El botón vive al inicio del contenido, debajo del encabezado. */
const backButton = (page: Page, name: string | RegExp) =>
  page.getByRole('main').getByRole('link', { name });

const sameOrigin = (page: Page, baseURL: string | undefined) =>
  expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);

test.describe('entrando directo (enlace de WhatsApp o Google)', () => {
  test('la ficha vuelve a su categoría y lo dice en pantalla', async ({ page, context }) => {
    const product = await firstCatalogProduct(page);
    // Pestaña nueva: no hay historial del sitio
    const visitor = await context.newPage();
    await visitor.goto(product.href);
    const back = backButton(visitor, /^Volver a /);
    await expect(back).toBeVisible();
    const label = (await back.innerText()).trim();
    const href = await back.getAttribute('href');
    expect(href).toMatch(/^\/productos(\?cat=[\w-]+)?$/);

    await back.click();
    await expect(visitor).toHaveURL(href!);
    if (href !== '/productos') {
      // La sección elegida se ve en el título del catálogo
      const category = label.replace(/^Volver a /i, '');
      await expect(visitor.getByRole('heading', { level: 1 })).toHaveText(
        new RegExp(category, 'i'),
      );
    }
  });

  for (const [path, name, target] of [
    ['/carrito', 'Volver a Productos', '/productos'],
    ['/nosotros', 'Volver al inicio', '/'],
    ['/esta-pagina-no-existe', 'Volver al inicio', '/'],
  ] as const) {
    test(`${path} → «${name}»`, async ({ page }) => {
      await page.goto(path);
      await backButton(page, name).click();
      await expect(page).toHaveURL(target);
    });
  }

  test('el inicio no tiene botón «Volver»', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(backButton(page, /^Volver/)).toHaveCount(0);
  });

  test('nunca saca al visitante del sitio, aunque viniera de otra página', async ({
    page,
    baseURL,
  }) => {
    // Una entrada anterior que no es del sitio (como venir desde WhatsApp)
    await page.goto('about:blank');
    await page.goto('/contacto');
    await backButton(page, 'Volver al inicio').click();
    await expect(page).toHaveURL('/');
    sameOrigin(page, baseURL);
  });

  test('después de recargar, la ficha sigue volviendo a la página anterior', async ({ page }) => {
    await page.goto('/productos');
    await productLinks(page).first().click();
    await expect(page).toHaveURL(/\/productos\/[0-9a-f-]{36}$/);
    await page.reload();
    const back = backButton(page, 'Volver a la página anterior');
    await expect(back).toHaveText('Volver');
    await back.click();
    await expect(page).toHaveURL('/productos');
  });
});

test.describe('navegando por el sitio', () => {
  test('desde la ficha vuelve al catálogo con sus filtros y su posición', async ({ page }) => {
    await page.goto('/productos?orden=precio-asc');
    const links = productLinks(page);
    await expect(links.first()).toBeVisible();
    // Un producto de más abajo, para que haya desplazamiento que recuperar
    const target = links.nth(Math.min(5, (await links.count()) - 1));
    await target.scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => window.scrollY);
    await target.click();
    await expect(page).toHaveURL(/\/productos\/[0-9a-f-]{36}$/);

    const back = backButton(page, 'Volver a la página anterior');
    await expect(back).toHaveText('Volver');
    await back.click();
    await expect(page).toHaveURL('/productos?orden=precio-asc');
    await expect(links.first()).toBeVisible();
    if (scrolled > 0) {
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(scrolled / 2);
    }
  });
});

for (const theme of ['light', 'dark'] as const) {
  test.describe(`axe con el botón por el historial (${theme === 'light' ? 'claro' : 'oscuro'})`, () => {
    test.use({ colorScheme: theme });

    test('ficha abierta desde el catálogo', async ({ page }) => {
      await page.goto('/productos');
      await productLinks(page).first().click();
      await expect(backButton(page, 'Volver a la página anterior')).toBeVisible();
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual(
        [],
      );
    });
  });
}

test.describe('panel: cambios sin guardar', () => {
  const credentials = adminCredentials();

  test('pregunta antes de salir; «Seguir editando» se queda y «Salir sin guardar» sale', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium', 'El panel con sesión se prueba en Chromium');
    test.skip(!credentials, MISSING_CREDENTIALS);
    await signIn(page, credentials!);
    await page.getByRole('link', { name: 'Nuevo producto' }).click();
    await page.getByLabel(/^SKU/).fill('E2E-VOLVER-SIN-GUARDAR');

    const back = backButton(page, 'Volver a la página anterior');
    await back.click();
    const dialog = page.getByRole('dialog', { name: '¿Salir sin guardar?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Seguir editando' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByLabel(/^SKU/)).toHaveValue('E2E-VOLVER-SIN-GUARDAR');

    await back.click();
    await dialog.getByRole('button', { name: 'Salir sin guardar' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible();
  });
});
