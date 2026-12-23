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
