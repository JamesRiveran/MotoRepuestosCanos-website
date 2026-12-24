import { expect, test } from './support/test';

/*
 * La firma diagonal (AV4, v2.25): una página que termina en una banda con diagonal (la 404) no
 * deja dos diagonales seguidas con una franja vacía en medio: el pie sube debajo de la banda, sin
 * su propia diagonal (24-dic). En las demás páginas el pie conserva la suya.
 */
for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`tema ${colorScheme === 'light' ? 'claro' : 'oscuro'}`, () => {
    test.use({ colorScheme });

    test('404: el pie empieza debajo de la diagonal de la banda, sin hueco', async ({ page }) => {
      await page.goto('/esta-pagina-no-existe');
      const band = page.locator('[data-band-end]');
      const footer = page.getByRole('contentinfo');
      await expect(band).toBeVisible();
      await expect(footer).toHaveCSS('clip-path', 'none');
      const bandBox = await band.boundingBox();
      const footerBox = await footer.boundingBox();
      expect(bandBox && footerBox).toBeTruthy();
      // El pie se mete debajo del corte de la banda (nunca queda un hueco entre los dos)
      expect(footerBox!.y).toBeLessThan(bandBox!.y + bandBox!.height);
      expect(footerBox!.y).toBeGreaterThan(bandBox!.y + bandBox!.height - 40);
    });

    test('carrito vacío: el pie conserva su diagonal', async ({ page }) => {
      await page.goto('/carrito');
      await expect(page.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeVisible();
      await expect(page.getByRole('contentinfo')).not.toHaveCSS('clip-path', 'none');
    });
  });
}
