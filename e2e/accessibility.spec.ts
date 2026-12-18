import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './support/test';
import { adminCredentials, MISSING_CREDENTIALS, signIn } from './support/admin';
import { firstCatalogProduct, productLinks } from './support/catalog';
import { pickTestPhoto } from './support/photo';
import { blockWhatsApp } from './support/public-rules';

/** WCAG 2.1 A y AA (incluye contraste 4,5:1, sección 11.3 de los requerimientos). */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * Espera a que la página muestre su contenido (nunca `networkidle`: una foto o una fuente externa
 * lenta la dejaba esperando hasta agotar el tiempo): el contenido principal visible y ningún
 * indicador de carga (`aria-busy`, esqueletos y spinners con «Cargando…» o «Verificando…»). El
 * mapa de /contacto, que axe también revisa, se espera aparte: es la única espera a la red externa.
 */
async function waitForContent(page: Page) {
  await expect(page.getByRole('main')).toBeVisible();
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: /^(Cargando|Verificando)/ })).toHaveCount(
    0,
  );
  await expect(page.locator('[role="status"][aria-label^="Cargando"]')).toHaveCount(0);
  const map = page.locator('iframe[title^="Mapa"]');
  if ((await map.count()) > 0) {
    await map.scrollIntoViewIfNeeded();
    await expect(page.frameLocator('iframe[title^="Mapa"]').locator('body')).toBeVisible({
      timeout: 20_000,
    });
  }
}

async function expectNoAxeViolations(page: Page, label: string) {
  await waitForContent(page);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.map((n) => n.target.join(' ')).join('\n    ')}`,
  );
  expect(summary, `axe en ${label}`).toEqual([]);
}

/** El elemento con foco (o su contenedor) tiene un indicador visible: contorno o sombra. */
async function expectVisibleFocus(page: Page) {
  const focus = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    // El indicador puede estar en el elemento o en su contenedor (:focus-within)
    const ring = (node: Element) => {
      const style = getComputedStyle(node);
      const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      return outline || style.boxShadow !== 'none';
    };
    let node: Element | null = el;
    let visible = false;
    for (let depth = 0; node && depth < 3 && !visible; depth++, node = node.parentElement) {
      visible = ring(node) && (node === el || node.matches(':focus-within'));
    }
    return { tag: el.outerHTML.slice(0, 120), visible };
  });
  expect(focus, 'algo debe tener el foco').not.toBeNull();
  expect(focus!.visible, `foco visible en ${focus!.tag}`).toBe(true);
}

/*
 * Cada revisión con axe corre en los dos temas (RF-51): el sistema del navegador simulado en claro
 * y en oscuro, sin elección guardada, así que la página sigue a prefers-color-scheme.
 */
for (const theme of ['light', 'dark'] as const) {
  test.describe(`tema ${theme === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme: theme });

    test.describe('axe: páginas públicas', () => {
      test('inicio, catálogo, ficha, carrito, nosotros, contacto y 404', async ({ page }) => {
        // Siete páginas, y /contacto carga el mapa de Google: en Firefox pasa de los 45 s normales
        test.slow();
        const product = await firstCatalogProduct(page);
        const pages = [
          '/',
          '/productos',
          product.href,
          '/carrito',
          '/nosotros',
          '/contacto',
          '/no-existe',
        ];
        for (const path of pages) {
          await page.goto(path);
          await expectNoAxeViolations(page, path);
        }
      });

      test('carrito con productos y aviso de condiciones', async ({ page, browserName }) => {
        // El Firefox de Playwright se cae al analizar este diálogo con axe (fuera de axe abre bien;
        // ver cart-quote.spec.ts). Se revisa en Chromium, móvil y WebKit.
        test.skip(
          browserName === 'firefox',
          'Firefox de Playwright se cae con axe en este diálogo',
        );
        await blockWhatsApp(page);
        const product = await firstCatalogProduct(page);
        await page.goto(product.href);
        await page
          .getByRole('button', { name: /Agregar al carrito/ })
          .first()
          .click();
        await page.goto('/carrito');
        await expect(page.getByRole('heading', { name: 'Tu lista de repuestos' })).toBeVisible();
        await expectNoAxeViolations(page, 'carrito con productos');
        await page.getByRole('button', { name: /^Consultar disponibilidad/ }).click();
        await expect(page.getByRole('dialog', { name: 'Antes de continuar' })).toBeVisible();
        await expectNoAxeViolations(page, 'aviso de condiciones');
      });

      test('menú móvil abierto', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto('/');
        await page.getByRole('button', { name: 'Abrir menú' }).click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expectNoAxeViolations(page, 'menú móvil');
      });

      test('búsqueda del encabezado abierta', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('banner').getByRole('button', { name: 'Buscar productos' }).click();
        await page.getByRole('searchbox', { name: 'Buscar productos' }).fill('casco');
        await expectNoAxeViolations(page, 'búsqueda');
      });
    });

    test.describe('axe: acceso al panel', () => {
      for (const path of ['/admin/login', '/admin/recuperar-clave']) {
        test(path, async ({ page }) => {
          await page.goto(path);
          await expectNoAxeViolations(page, path);
        });
      }
    });

    test.describe('axe: panel con sesión', () => {
      const credentials = adminCredentials();
      test.skip(!credentials, MISSING_CREDENTIALS);

      test('listado, formulario, quitar el fondo y encuadre de la foto', async ({
        page,
        browserName,
      }) => {
        test.skip(browserName !== 'chromium', 'El panel se revisa en Chromium');
        await signIn(page, credentials!);
        await expectNoAxeViolations(page, '/admin');
        await page.getByRole('link', { name: 'Nuevo producto' }).click();
        await expect(page.getByRole('heading', { level: 1, name: 'Nuevo producto' })).toBeVisible();
        await expectNoAxeViolations(page, '/admin/productos/nuevo');
        // Quitar el fondo y encuadre de la foto (no guarda nada)
        await pickTestPhoto(page, 1600, 800, 'fondo');
        const remover = page.getByRole('dialog', { name: 'Quita el fondo' });
        await expect(remover.getByTestId('bg-status')).toHaveText('Fondo detectado: verde.');
        await expectNoAxeViolations(page, 'quitar el fondo');
        await remover.getByRole('button', { name: 'Quitar también una zona (toca)' }).click();
        await remover.getByRole('switch', { name: 'Quitar sombras' }).click();
        await remover.getByRole('radio', { name: 'Tarjeta (modo oscuro)' }).check();
        await expectNoAxeViolations(page, 'quitar el fondo con herramientas');
        await remover.getByRole('button', { name: 'Mantener el fondo' }).click();
        const cropper = page.getByRole('dialog', { name: 'Encuadra la foto' });
        await expect(cropper).toBeVisible();
        await expectNoAxeViolations(page, 'encuadre de la foto');
        await cropper.getByRole('switch', { name: 'Mostrar completa' }).click();
        await expectNoAxeViolations(page, 'encuadre de la foto completa');
        await cropper.getByRole('button', { name: 'Cancelar' }).click();
        await expect(cropper).toBeHidden();
      });
    });
  });
}

test.describe('teclado', () => {
  test('el primer Tab ofrece «Saltar al contenido» y lleva al contenido', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari no recorre enlaces con Tab por defecto');
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Saltar al contenido' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#contenido$/);
  });

  test('cada elemento enfocable muestra el foco (inicio y catálogo)', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari no recorre enlaces con Tab por defecto');
    for (const path of ['/', '/productos']) {
      await page.goto(path);
      // El contenido que se recorre con Tab: encabezado y tarjetas (inicio), tarjetas (catálogo)
      if (path === '/') await expect(page.getByRole('banner')).toBeVisible();
      await expect(productLinks(page).first()).toBeVisible();
      await waitForContent(page);
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        await expectVisibleFocus(page);
      }
    }
  });

  test('la búsqueda se abre y se cierra con el teclado y devuelve el foco', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari no recorre enlaces con Tab por defecto');
    await page.goto('/');
    const open = page.getByRole('banner').getByRole('button', { name: 'Buscar productos' });
    await open.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('searchbox', { name: 'Buscar productos' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('searchbox', { name: 'Buscar productos' })).toBeHidden();
    await expect(open).toBeFocused();
  });

  test('el carrito se maneja con el teclado hasta el aviso de condiciones', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === 'webkit', 'Safari no recorre enlaces con Tab por defecto');
    await blockWhatsApp(page);
    const product = await firstCatalogProduct(page);
    await page.goto(product.href);
    await page
      .getByRole('button', { name: /Agregar al carrito/ })
      .first()
      .focus();
    await page.keyboard.press('Enter');
    await page.goto('/carrito');
    const increase = page.getByRole('button', { name: 'Aumentar cantidad' }).first();
    await increase.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('input[inputmode="numeric"]').first()).toHaveValue('2');
    await page.getByRole('button', { name: /^Consultar disponibilidad/ }).focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Antes de continuar' });
    await expect(dialog).toBeVisible();
    // El foco queda dentro del diálogo y Escape lo cierra
    await expect(dialog.locator(':focus')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});
