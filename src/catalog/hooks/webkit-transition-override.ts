import { parseWebKitTransitionParam } from '../model/view-transition-engine';

/**
 * Encendido de la transición en WebKit solo para quien abre el sitio con `?transicion-webkit=1`
 * (prueba en un iPhone real, 23-dic). Se guarda en sessionStorage: dura lo que dura la pestaña y
 * no pasa a otras pestañas ni a otras visitas. Sin sessionStorage (modo privado estricto), queda
 * apagada como para todos.
 */
export const WEBKIT_TRANSITION_KEY = 'canos-transicion-webkit';

type SessionStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const browserStorage = (): SessionStore => window.sessionStorage;

/** Lo llama `main.tsx` al arrancar, antes de que la navegación quite el parámetro de la URL. */
export function captureWebKitTransitionOverride(
  search: string = window.location.search,
  storage: () => SessionStore = browserStorage,
): void {
  const value = parseWebKitTransitionParam(search);
  if (value === null) return;
  try {
    if (value) storage().setItem(WEBKIT_TRANSITION_KEY, '1');
    else storage().removeItem(WEBKIT_TRANSITION_KEY);
  } catch {
    // Sin sessionStorage la transición sigue apagada en WebKit
  }
}

export function isWebKitTransitionForced(storage: () => SessionStore = browserStorage): boolean {
  try {
    return storage().getItem(WEBKIT_TRANSITION_KEY) === '1';
  } catch {
    return false;
  }
}
