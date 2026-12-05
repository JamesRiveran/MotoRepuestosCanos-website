import { expect, test } from '@playwright/test';
import { firstCatalogProduct } from './support/catalog';

/*
 * Lo que depende del alojamiento: las rutas de la SPA abren al recargar (vercel.json) y el bloqueo
 * de indexación de la demo. E2E_EXPECT_NOINDEX=true cuando se prueba la demo (VITE_NOINDEX=true).
 */
const expectNoindex = (process.env.E2E_EXPECT_NOINDEX ?? process.env.VITE_NOINDEX) === 'true';

test('las rutas del sitio abren directo (al recargar no hay 404)', async ({ page, request }) => {
  const product = await firstCatalogProduct(page);
  for (const path of ['/productos', product.href, '/carrito', '/nosotros', '/admin/login']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('main'), `${path} tras recargar`).toBeVisible();
  }
});

test(`indexación: ${expectNoindex ? 'bloqueada (demo)' : 'permitida'}`, async ({
  page,
  request,
}) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  const text = await robots.text();
  await page.goto('/');
  const meta = page.locator('meta[name="robots"]');
  if (expectNoindex) {
    expect(text).toMatch(/^Disallow: \/$/m);
    await expect(meta).toHaveAttribute('content', 'noindex, nofollow');
  } else {
    expect(text).toMatch(/^Allow: \/$/m);
    await expect(meta).toHaveCount(0);
  }
});

test('la imagen para compartir existe', async ({ page, request }) => {
  await page.goto('/');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toMatch(/\/og-image\.png$/);
  const response = await request.get(image!);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/png');
});
