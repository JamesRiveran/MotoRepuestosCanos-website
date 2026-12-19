import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/test';
import { adminCredentials, MISSING_CREDENTIALS, signIn } from './support/admin';
import { createTestEmployee, deleteTestEmployee, rolesNotReady } from './support/staff';

/*
 * Botón para mostrar u ocultar la contraseña (PasswordInput) en todas las pantallas que lo usan:
 * inicio de sesión, definir contraseña (invitación y recuperación) y cambio obligatorio de la
 * contraseña temporal del empleado. En escritorio y en Pixel 7 (toques reales), con axe en los dos
 * temas. Las pantallas con sesión solo en Chromium y Pixel 7; el empleado de prueba se retira al
 * terminar (solo el suyo, para no tocar los de otras pruebas en paralelo).
 */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const credentials = adminCredentials();

/*
 * En Firefox, axe sobre un campo de contraseña con texto (o que cambia después de axe) cuelga la
 * página de Playwright, también con el campo de antes, sin botón. Ahí se revisa solo el
 * comportamiento; axe de /admin/login en Firefox ya corre en accessibility.spec.ts (campo vacío).
 */
async function expectNoAxeViolations(page: Page, label: string) {
  if (test.info().project.name === 'firefox') return;
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(
    violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    `axe en ${label}`,
  ).toEqual([]);
}

/** Pulsa como lo haría la persona: toque en el celular, clic en el escritorio. */
async function press(_page: Page, target: Locator) {
  if (test.info().project.use.hasTouch) await target.tap();
  else await target.click();
}

/**
 * Revisa un campo con su botón: empieza oculto, alterna sin quitarle el foco ni mover el cursor,
 * el área del botón mide al menos 44 × 44 y autocomplete se conserva.
 */
async function checkToggle(page: Page, scope: Locator, label: string, autocomplete: string) {
  const field = scope.getByLabel(label, { exact: true });
  const wrapper = field.locator('xpath=..');
  const show = wrapper.getByRole('button', { name: 'Mostrar contraseña' });

  await expect(field).toHaveAttribute('type', 'password');
  await expect(field).toHaveAttribute('autocomplete', autocomplete);
  await expect(show).toHaveAttribute('aria-pressed', 'false');
  await expect(show).toHaveAttribute('type', 'button');

  const box = await show.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);

  await field.fill('Prueba-123');
  await field.focus();
  await field.evaluate((el: HTMLInputElement) => el.setSelectionRange(3, 3));

  await press(page, show);
  await expect(field).toHaveAttribute('type', 'text');
  await expect(field).toHaveValue('Prueba-123');
  await expect(field).toBeFocused();
  expect(await field.evaluate((el: HTMLInputElement) => el.selectionStart)).toBe(3);
  const hide = wrapper.getByRole('button', { name: 'Ocultar contraseña' });
  await expect(hide).toHaveAttribute('aria-pressed', 'true');

  await press(page, hide);
  await expect(field).toHaveAttribute('type', 'password');
  await expect(field).toBeFocused();
}

/** Con teclado: Tab llega al botón, con foco visible, y Enter lo alterna. */
async function checkKeyboard(page: Page, scope: Locator, label: string) {
  const field = scope.getByLabel(label, { exact: true });
  await field.focus();
  await page.keyboard.press('Tab');
  const show = field.locator('xpath=..').getByRole('button', { name: 'Mostrar contraseña' });
  await expect(show).toBeFocused();
  const outline = await show.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe('none');
  await page.keyboard.press('Enter');
  await expect(field).toHaveAttribute('type', 'text');
  await page.keyboard.press('Enter');
  await expect(field).toHaveAttribute('type', 'password');
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`tema ${theme === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme: theme });

    test('inicio de sesión: mostrar y ocultar, y se oculta al enviar', async ({ page }) => {
      await page.goto('/admin/login');
      const form = page.locator('form');
      const password = page.getByLabel('Contraseña', { exact: true });
      // axe con el campo oculto y mostrado (y luego con texto en las pantallas con sesión)
      await expectNoAxeViolations(page, `/admin/login (${theme}, oculta)`);
      await press(page, form.getByRole('button', { name: 'Mostrar contraseña' }));
      await expect(password).toHaveAttribute('type', 'text');
      await expectNoAxeViolations(page, `/admin/login (${theme}, mostrada)`);
      await press(page, form.getByRole('button', { name: 'Ocultar contraseña' }));

      await checkToggle(page, form, 'Contraseña', 'current-password');
      if (!test.info().project.use.hasTouch) await checkKeyboard(page, form, 'Contraseña');

      // Mostrada, el botón no envía el formulario
      await press(page, form.getByRole('button', { name: 'Mostrar contraseña' }));
      await expect(password).toHaveAttribute('type', 'text');
      await expect(page).toHaveURL(/\/admin\/login/);

      // Al enviar (aquí falla la validación del correo vacío) vuelve a ocultarse
      await press(page, page.getByRole('button', { name: /Ingresar/ }));
      await expect(password).toHaveAttribute('type', 'password');
      await expect(page).toHaveURL(/\/admin\/login/);
    });
  });
}

test.describe('con sesión', () => {
  test.skip(!credentials, MISSING_CREDENTIALS);
  test.beforeEach(() => {
    const project = test.info().project.name;
    test.skip(project !== 'chromium' && project !== 'movil', 'Solo Chromium y Pixel 7');
  });

  test('definir contraseña: cada campo con su propio botón, en los dos temas', async ({ page }) => {
    await signIn(page, credentials!);
    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto('/admin/definir-clave');
      const form = page.locator('form');
      await expect(form.getByRole('button', { name: 'Mostrar contraseña' })).toHaveCount(2);
      await checkToggle(page, form, 'Nueva contraseña', 'new-password');

      // No comparten estado: mostrar la primera no muestra la segunda
      const first = form.getByLabel('Nueva contraseña', { exact: true });
      const second = form.getByLabel('Repite la contraseña', { exact: true });
      await press(page, first.locator('xpath=..').getByRole('button'));
      await expect(first).toHaveAttribute('type', 'text');
      await expect(second).toHaveAttribute('type', 'password');
      await checkToggle(page, form, 'Repite la contraseña', 'new-password');
      await expectNoAxeViolations(page, `/admin/definir-clave (${theme})`);
      // No se guarda: el administrador de prueba conserva su contraseña
    }
  });

  test('cambio obligatorio de la contraseña temporal del empleado', async ({ page }) => {
    const reason = await rolesNotReady(credentials!);
    test.skip(reason !== null, reason ?? '');
    const employee = await createTestEmployee(credentials!, 'ojito', ['productos.ver']);
    try {
      await page.goto('/admin/login');
      await page.getByLabel('Correo electrónico').fill(employee.email);
      const password = page.getByLabel('Contraseña', { exact: true });
      await password.fill(employee.temporaryPassword);
      await press(page, page.getByRole('button', { name: 'Mostrar contraseña' }));
      await expect(password).toHaveValue(employee.temporaryPassword);
      await press(page, page.getByRole('button', { name: /Ingresar/ }));

      await expect(
        page.getByRole('heading', { name: 'Cambia tu contraseña temporal' }),
      ).toBeVisible();
      const form = page.locator('form');
      // Al cambiar de paso, los campos nuevos empiezan ocultos
      await expect(form.getByRole('button', { name: 'Mostrar contraseña' })).toHaveCount(2);
      await checkToggle(page, form, 'Nueva contraseña', 'new-password');
      await checkToggle(page, form, 'Repite la contraseña', 'new-password');
      for (const theme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme: theme });
        await expectNoAxeViolations(page, `cambio obligatorio (${theme})`);
      }
    } finally {
      await deleteTestEmployee(credentials!, employee.userId);
    }
  });
});
