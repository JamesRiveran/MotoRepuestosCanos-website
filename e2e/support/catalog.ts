import { expect, type Locator, type Page } from '@playwright/test';

export type ListedProduct = { name: string; href: string };

/**
 * Nombre de los productos temporales que crea y borra admin-products.spec.ts. Corre en paralelo:
 * si otra prueba los toma como «primer producto», pueden desaparecer a mitad de la prueba.
 */
export const TEMPORARY_PRODUCT_NAME = /Producto de prueba E2E/;

/**
 * Abre el catálogo y devuelve el primer producto publicado que no sea temporal de las pruebas
 * (los datos cambian: no se fijan).
 */
export async function firstCatalogProduct(page: Page): Promise<ListedProduct> {
  await page.goto('/productos');
  const link = productLinks(page).filter({ hasNotText: TEMPORARY_PRODUCT_NAME }).first();
  await expect(link).toBeVisible();
  const name = (await link.innerText()).trim();
  const href = await link.getAttribute('href');
  expect(name).not.toBe('');
  expect(href).toMatch(/^\/productos\/[0-9a-f-]{36}$/);
  return { name, href: href! };
}

/** Enlace del nombre de cada tarjeta (la foto repite el enlace, pero está oculta al teclado). */
export function productLinks(page: Page): Locator {
  return page.getByRole('main').locator('article h3 a[href^="/productos/"]');
}

/** Carrito guardado (clave `canos-cart-v1` de Zustand persist). */
export function cartLines(page: Page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('canos-cart-v1');
    const state = raw ? (JSON.parse(raw) as { state?: { lines?: unknown[] } }).state : null;
    return (state?.lines ?? []) as {
      productId: string;
      sku: string;
      name: string;
      price: number;
      taxRate: number;
      quantity: number;
    }[];
  });
}
