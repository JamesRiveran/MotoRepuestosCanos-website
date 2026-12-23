/**
 * ¿El navegador usa el motor WebKit? (Safari en Mac, y en iPhone y iPad todos los navegadores,
 * también Chrome, Firefox y Edge.) La transición de la tarjeta a la ficha (fase 5) se apaga ahí:
 * el 23-dic el WebKit de Playwright cerró la página (el proceso se cae) al pasar del catálogo
 * ordenado por precio a una ficha con una View Transition. Se vuelve a encender cuando se compruebe
 * en un iPhone real.
 */
export function isWebKitEngine(userAgent: string): boolean {
  if (/\b(iPhone|iPad|iPod)\b/.test(userAgent)) return true;
  return (
    /AppleWebKit/.test(userAgent) &&
    !/(Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android)/.test(userAgent)
  );
}

/**
 * Interruptor para probar la transición en un iPhone real sin encenderla a los clientes (23-dic):
 * `?transicion-webkit=1` la enciende en esa pestaña y `?transicion-webkit=0` la apaga.
 */
export const WEBKIT_TRANSITION_PARAM = 'transicion-webkit';

/** `true` (encender), `false` (apagar) o `null` (la URL no dice nada). */
export function parseWebKitTransitionParam(search: string): boolean | null {
  const value = new URLSearchParams(search).get(WEBKIT_TRANSITION_PARAM);
  if (value === '1') return true;
  if (value === '0') return false;
  return null;
}
