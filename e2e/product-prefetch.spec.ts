import type { Request } from '@playwright/test';
import { expect, test } from './support/test';
import { firstCatalogProduct } from './support/catalog';
import { expectNoStockText, watchStockRequests } from './support/public-rules';

/*
 * Ficha con consulta adelantada (fase 10c): index.html pide el producto antes de que cargue el
 * JavaScript, con un GET simple (clave pública en la URL, sin cabeceras propias). Si falla, la ficha
 * consulta con el cliente de Supabase como siempre.
 */
const productRequests = (requests: Request[], id: string) =>
  requests.filter((r) => r.url().includes('/rest/v1/products?') && r.url().includes(`id=eq.${id}`));

test('la ficha usa la consulta adelantada: una sola petición, GET simple y sin stock', async ({
  page,
}) => {
  const product = await firstCatalogProduct(page);
  const id = product.href.split('/').pop()!;
  const stockRequests = watchStockRequests(page);
  const requests: Request[] = [];
  page.on('request', (request) => requests.push(request));

  await page.goto(product.href);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  await page.waitForLoadState('networkidle');

  const [prefetch, ...others] = productRequests(requests, id);
  expect(others, 'la ficha no vuelve a pedir el producto').toEqual([]);
  expect(prefetch?.method()).toBe('GET');
  expect(prefetch?.url()).toContain('apikey=');
  const headers = await prefetch!.allHeaders();
  // Sin cabeceras propias (ni apikey ni authorization): el navegador no hace preflight de CORS
  expect(headers.apikey).toBeUndefined();
  expect(headers.authorization).toBeUndefined();
  expect(prefetch!.url()).not.toMatch(/stock/i);
  await expectNoStockText(page);
  expect(stockRequests).toEqual([]);
});

test('si la consulta adelantada falla, la ficha se muestra igual (respaldo)', async ({ page }) => {
  const product = await firstCatalogProduct(page);
  const id = product.href.split('/').pop()!;
  await page.route(
    (url) => url.pathname.endsWith('/rest/v1/products') && url.searchParams.has('apikey'),
    (route) => route.fulfill({ status: 500, body: '{"message":"falla simulada"}' }),
  );
  const requests: Request[] = [];
  page.on('request', (request) => requests.push(request));

  await page.goto(product.href);
  await expect(page.getByRole('heading', { level: 1, name: product.name })).toBeVisible();
  // Dos peticiones del producto: la adelantada (falló) y la del respaldo con el cliente
  expect(productRequests(requests, id).length).toBeGreaterThanOrEqual(2);
  await expectNoStockText(page);
});
