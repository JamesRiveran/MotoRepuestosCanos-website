import { afterEach, describe, expect, it } from 'vitest';

/**
 * Guardia del entorno de pruebas: el carrito persiste en localStorage y sus pruebas deben usar el de jsdom.
 * Si falla, revisar `test.execArgv` en vite.config.ts (bandera --no-experimental-webstorage de Node).
 */
describe('entorno de pruebas', () => {
  afterEach(() => window.localStorage.clear());

  it('usa el localStorage de jsdom y no el experimental de Node', () => {
    expect(navigator.userAgent).toContain('jsdom');
    expect(window.localStorage).toBeInstanceOf(window.Storage);
    expect(globalThis.localStorage).toBe(window.localStorage);
    window.localStorage.setItem('prueba', 'ok');
    expect(window.localStorage.getItem('prueba')).toBe('ok');
  });
});
