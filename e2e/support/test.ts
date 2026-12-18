import { test as base } from '@playwright/test';
import { REMOTE_SITE } from './photo-storage';

/*
 * `test` y `expect` de todas las pruebas E2E (la regla de ESLint lo exige). Contra el build local,
 * las fuentes de Google no se piden: la hoja de fonts.googleapis.com responde vacía y
 * fonts.gstatic.com se cancela. Así ninguna prueba espera a la red de Google (una hoja que tardaba
 * dejaba `goto` y `reload` esperando el evento `load` hasta agotar el tiempo) y el sitio se ve con
 * la fuente de respaldo, que no cambia colores ni contraste. Contra un sitio publicado
 * (E2E_BASE_URL) las fuentes se cargan reales.
 */
export const test = base.extend<{ fakeFonts: void }>({
  fakeFonts: [
    async ({ context }, use) => {
      if (!REMOTE_SITE) {
        await context.route('https://fonts.googleapis.com/**', (route) =>
          route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
        );
        await context.route('https://fonts.gstatic.com/**', (route) => route.abort());
      }
      await use();
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
