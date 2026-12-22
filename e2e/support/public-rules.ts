import { expect, type Page, type Request } from '@playwright/test';

/**
 * Palabras que delatarían existencias al cliente (requerimientos v2.4: el stock no se muestra de
 * ninguna forma). «Consultar disponibilidad por WhatsApp» sí está permitido: es la acción.
 */
const STOCK_WORDS =
  /\b(stock|existencias?|agotad[oa]s?|inventario|sin unidades|unidades disponibles|quedan \d+|pocas unidades|en bodega)\b/i;

/** El texto visible de la página no menciona existencias. */
export async function expectNoStockText(page: Page) {
  const text = await page.locator('body').innerText();
  expect(text, 'el cliente no debe ver existencias').not.toMatch(STOCK_WORDS);
}

/**
 * Al cliente nunca se le dice que un producto es exento de IVA (requerimientos v2.21): ni en la
 * página ni en el mensaje de WhatsApp. Los exentos no llevan ninguna nota de impuestos.
 */
export const EXEMPT_WORDS = /\bexent[oa]s?\b/i;

/** El texto visible de la página no dice «exento». */
export async function expectNoExemptText(page: Page) {
  const text = await page.locator('body').innerText();
  expect(text, 'el cliente no debe ver «Exento de IVA»').not.toMatch(EXEMPT_WORDS);
}

/** El mensaje de WhatsApp no dice «exento». */
export function expectNoExemptInMessage(text: string) {
  expect(text, 'el mensaje de WhatsApp no debe decir «exento»').not.toMatch(EXEMPT_WORDS);
}

/** Nunca se dice «solicitud enviada»: el cliente envía el mensaje desde WhatsApp (sección 9). */
export async function expectNoSentClaim(page: Page) {
  const text = await page.locator('body').innerText();
  expect(text).not.toMatch(/solicitud enviada/i);
}

/**
 * Registra las consultas a la base que pidan stock o el precio sin IVA (v2.15). El sitio público
 * nunca las hace (el visitante ni siquiera tiene permiso sobre esas columnas). Devuelve la lista
 * para revisarla al final.
 */
/** Columnas que el visitante no puede leer: existencias y precio sin IVA. */
const PRIVATE_COLUMNS = /stock|base_price/i;

export function watchStockRequests(page: Page): string[] {
  const offending: string[] = [];
  page.on('request', (request: Request) => {
    const url = decodeURIComponent(request.url());
    if (url.includes('/rest/v1/') && PRIVATE_COLUMNS.test(url)) offending.push(url);
    const body = request.postData();
    if (url.includes('/rest/v1/') && body && PRIVATE_COLUMNS.test(body)) {
      offending.push(`${url} ${body}`);
    }
  });
  return offending;
}

/** El número comercial de WhatsApp (requerimientos: wa.me/50685655646). */
export const WHATSAPP_PREFIX = 'https://wa.me/50685655646?text=';

/** Texto del mensaje que lleva un enlace de WhatsApp. */
export function whatsappText(href: string | null): string {
  expect(href).toBeTruthy();
  expect(href!.startsWith(WHATSAPP_PREFIX), `enlace: ${href}`).toBe(true);
  return new URL(href!).searchParams.get('text') ?? '';
}

/** Responde en lugar de WhatsApp para que la prueba nunca salga del sitio. */
export async function blockWhatsApp(page: Page) {
  await page
    .context()
    .route(/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, (route) =>
      route.fulfill({ status: 200, contentType: 'text/plain', body: 'WhatsApp (simulado)' }),
    );
}
