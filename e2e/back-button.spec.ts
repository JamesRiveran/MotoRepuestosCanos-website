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

/**
 * El diálogo agrega su entrada al historial justo después de abrirse; una persona no alcanza a
 * presionar «atrás» antes, la prueba sí.
 */
const dialogEntryReady = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(
        () => (history.state as { usr?: { canosDialog?: string } } | null)?.usr?.canosDialog,
      ),
    )
    .toBeTruthy();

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

test('al bajar, la franja del botón queda fija justo debajo del encabezado', async ({ page }) => {
  await page.goto('/productos');
  const bar = page.locator('[data-back-bar]');
  // La franja también lleva las migas de pan (AV1, v2.25): se mide el botón
  await expect(bar.getByRole('link', { name: /^Volver/ })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  // Se mide todo en el mismo cuadro: la página puede seguir acomodándose mientras carga
  const gap = () =>
    page.evaluate(() => {
      const header = document.querySelector('header')!.getBoundingClientRect();
      return Math.abs(
        document.querySelector('[data-back-bar]')!.getBoundingClientRect().top - header.bottom,
      );
    });
  // Pegada al encabezado, sin hueco ni encima
  await expect.poll(gap).toBeLessThanOrEqual(1);
  // Compacta: el botón conserva sus 44 px y la franja solo suma el relleno mínimo
  const box = await bar.boundingBox();
  const button = await bar.getByRole('link', { name: /^Volver/ }).boundingBox();
  expect(button!.height).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeLessThanOrEqual(button!.height + 12);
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
    await page.getByRole('textbox', { name: 'SKU', exact: true }).fill('E2E-VOLVER-SIN-GUARDAR');

    const back = backButton(page, 'Volver a la página anterior');
    await back.click();
    const dialog = page.getByRole('dialog', { name: '¿Salir sin guardar?' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Seguir editando' })).toBeFocused();
    await dialog.getByRole('button', { name: 'Seguir editando' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('textbox', { name: 'SKU', exact: true })).toHaveValue(
      'E2E-VOLVER-SIN-GUARDAR',
    );

    await back.click();
    await dialog.getByRole('button', { name: 'Salir sin guardar' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible();
  });
});

test.describe('el «atrás» del teléfono cierra los diálogos del sitio', () => {
  test('la búsqueda del encabezado', async ({ page }) => {
    await page.goto('/nosotros');
    await page.getByRole('banner').getByRole('button', { name: 'Buscar productos' }).click();
    const dialog = page.getByRole('dialog', { name: 'Buscar productos' });
    await expect(dialog).toBeVisible();
    await dialogEntryReady(page);
    await page.goBack();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL('/nosotros');
    // El botón «Volver» sigue llevando al inicio (la entrada del diálogo ya no está)
    await backButton(page, 'Volver al inicio').click();
    await expect(page).toHaveURL('/');
  });

  test('el aviso «Antes de continuar» de la consulta de un producto', async ({ page }) => {
    const product = await firstCatalogProduct(page);
    await page.goto(product.href);
    await page.getByRole('button', { name: 'Consultar este repuesto por WhatsApp' }).click();
    const dialog = page.getByRole('dialog', { name: 'Antes de continuar' });
    await expect(dialog).toBeVisible();
    await dialogEntryReady(page);
    await page.goBack();
    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(product.href);
  });

  test('cerrar con la X no deja una entrada de más en el historial', async ({ page }) => {
    await page.goto('/contacto');
    await page.getByRole('banner').getByRole('button', { name: 'Buscar productos' }).click();
    await page
      .getByRole('dialog', { name: 'Buscar productos' })
      .getByRole('button', { name: 'Cerrar' })
      .click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(backButton(page, 'Volver al inicio')).toBeVisible();
  });

  test.describe('en el celular', () => {
    test.skip(({ isMobile }) => !isMobile, 'El menú y el panel de filtros son del móvil');

    test('el menú', async ({ page }) => {
      await page.goto('/contacto');
      await page.getByRole('button', { name: 'Abrir menú' }).click();
      const menu = page.getByRole('dialog', { name: 'Menú' });
      await expect(menu).toBeVisible();
      await dialogEntryReady(page);
      await page.goBack();
      await expect(menu).toBeHidden();
      await expect(page).toHaveURL('/contacto');
    });

    test('un enlace del menú lleva a otra página; al volver no reaparece ni queda un paso vacío', async ({
      page,
    }) => {
      await page.goto('/contacto');
      await page.getByRole('button', { name: 'Abrir menú' }).click();
      await page
        .getByRole('dialog', { name: 'Menú' })
        .getByRole('link', { name: 'Nosotros' })
        .click();
      await expect(page).toHaveURL('/nosotros');
      await backButton(page, 'Volver a la página anterior').click();
      await expect(page).toHaveURL('/contacto');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      // Contacto se abrió directo: ya no hay historial del sitio antes
      await expect(backButton(page, 'Volver al inicio')).toBeVisible();
    });

    test('los filtros: el «atrás» cierra el panel y conserva lo que se eligió', async ({
      page,
    }) => {
      await page.goto('/productos');
      await page.getByRole('button', { name: /^Filtros/ }).click();
      const panel = page.getByRole('dialog', { name: 'Filtros' });
      await expect(panel).toBeVisible();
      // El primer enlace es «Todos los productos», ya elegido: se toma la primera sección
      await panel.getByRole('link').nth(1).click();
      await expect(page).toHaveURL(/\/productos\?.+/);
      const chosen = page.url();
      await expect(panel).toBeVisible();

      await dialogEntryReady(page);
      await page.goBack();
      await expect(panel).toBeHidden();
      await expect(page).toHaveURL(chosen);
    });
  });
});
