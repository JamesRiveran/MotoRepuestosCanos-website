import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './support/test';

/*
 * Campo «Busca una marca o modelo» del filtro del catálogo (requerimientos v2.16, RF-47), contra la
 * base real y solo leyendo. Las etiquetas cambian: se leen de la respuesta de `catalog_facets` (que
 * desde la v2.16 trae todas, de la más usada a la menos) y se busca una de las que no se muestran
 * con el campo vacío. En escritorio usa la barra lateral; en los proyectos de teléfono («movil» y
 * «webkit»), el panel de filtros. axe revisa el filtro con texto y con el aviso sin coincidencias, en los dos temas.
 */

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const LABEL = 'Busca una marca o modelo';
const VISIBLE = 30;
const NO_MATCH = 'zzqxw';

/** Abre una sección y devuelve todas sus etiquetas, tal como las devolvió la base. */
async function openSection(page: Page, slug: string): Promise<string[]> {
  const facets = page.waitForResponse(
    (r) => r.url().includes('/rest/v1/rpc/catalog_facets') && r.request().method() === 'POST',
  );
  await page.goto(`/productos?cat=${slug}`);
  const response = await facets;
  expect(response.ok()).toBe(true);
  expect(response.request().postDataJSON()).toMatchObject({ tag_limit: null });
  const rows = (await response.json()) as { tags: string[] }[];
  return rows[0]?.tags ?? [];
}

async function brandFilter(page: Page, mobile: boolean): Promise<Locator> {
  if (mobile) {
    await page.getByRole('button', { name: /^Filtros/ }).click();
    return page.getByRole('dialog').getByRole('group', { name: 'Marca o modelo' });
  }
  return page.getByRole('complementary', { name: 'Filtros' }).getByRole('group', {
    name: 'Marca o modelo',
  });
}

/**
 * Al cambiar un filtro, la grilla se atenúa (`aria-busy`, opacidad 0,55) mientras recarga: axe
 * mediría ese texto atenuado. Se espera a que termine y vuelva a opacidad completa.
 */
async function waitForResults(page: Page) {
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
  const grid = page.getByRole('main').locator('ul:has(article)').first();
  if ((await grid.count()) > 0) {
    await expect.poll(() => grid.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  }
}

async function expectNoAxeViolations(page: Page, label: string) {
  await waitForResults(page);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
  expect(summary, `axe en ${label}`).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`filtro «Marca o modelo» con campo (${colorScheme === 'light' ? 'claro' : 'oscuro'})`, () => {
    test.use({ colorScheme });

    test('busca entre todas las etiquetas de la sección, sin tildes ni mayúsculas', async ({
      page,
      isMobile,
    }) => {
      // «movil» (Pixel 7) y «webkit» (iPhone 13) no tienen barra lateral: usan el panel de filtros.
      const mobile = isMobile;
      // La sección con más etiquetas visibles hoy; si cambia, la prueba elige la que tenga más.
      let slug = 'motor';
      let tags = await openSection(page, slug);
      if (tags.length <= VISIBLE) {
        slug = 'chasis';
        tags = await openSection(page, slug);
      }
      test.skip(tags.length <= 8, 'Ninguna sección tiene más de 8 etiquetas: no hay campo.');

      const group = await brandFilter(page, mobile);
      const field = group.getByRole('searchbox', { name: LABEL });
      await expect(field).toBeVisible();
      await expect(group.getByRole('checkbox')).toHaveCount(Math.min(tags.length, VISIBLE));

      // Una etiqueta que no se ve con el campo vacío (si las hay), escrita en mayúsculas.
      const target = tags[Math.min(tags.length - 1, VISIBLE)]!;
      await field.fill(target.toUpperCase());
      const box = group.getByRole('checkbox', { name: target, exact: true });
      await expect(box).toBeVisible();
      await expectNoAxeViolations(page, `${slug} con «${target}»`);

      // La casilla sigue a la URL: se marca un instante después del clic (por eso no `check()`).
      await box.click();
      await expect(box).toBeChecked();
      await expect.poll(() => new URL(page.url()).searchParams.getAll('marca')).toContain(target);

      await field.fill(NO_MATCH);
      await expect(group.getByRole('status')).toHaveText(
        `No encontramos «${NO_MATCH}» en esta sección. Prueba con otra palabra.`,
      );
      // La marcada sigue visible aunque no coincida
      await expect(group.getByRole('checkbox', { name: target, exact: true })).toBeChecked();
      await expectNoAxeViolations(page, `${slug} sin coincidencias`);

      await field.press('Escape');
      await expect(field).toHaveValue('');
      if (mobile) await expect(page.getByRole('dialog')).toBeVisible();
    });
  });
}
