import { routes } from '@/shared/config';

/**
 * Botón «Volver» (RF-52, requerimientos v2.17). Reglas puras: a dónde lleva y qué dice.
 * Nunca saca al visitante del sitio: usa el historial solo si la entrada anterior es del sitio.
 */

/** Textos aprobados el 21-dic. */
export const BACK_TEXTS = {
  back: 'Volver',
  previousPage: 'Volver a la página anterior',
} as const;

/** Destino de respaldo: a dónde va quien entró directo, y su texto visible («Volver a Motor»). */
/**
 * `pending`: la página todavía no sabe a dónde lleva (la ficha espera su categoría). El botón
 * guarda su lugar sin mostrar un destino que después cambiaría (WebKit, 22-dic).
 */
export type BackFallback = { to: string; label: string; pending?: boolean };

/**
 * Tiempo máximo con el destino pendiente: con mala señal, el botón aparece con el destino de
 * respaldo de la ruta («Volver a Productos») en vez de quedarse invisible.
 */
export const BACK_PENDING_TIMEOUT_MS = 2000;

/** Lo que una página declara con `useBackFallback`: un destino, «todavía no se sabe» o nada. */
export type PageBackFallback = BackFallback | 'pending' | null;

export const backTo = (name: string, to: string): BackFallback => ({
  to,
  label: `${BACK_TEXTS.back} a ${name}`,
});

export const HOME_BACK: BackFallback = { to: routes.home, label: `${BACK_TEXTS.back} al inicio` };

export const CATALOG_BACK: BackFallback = backTo('Productos', routes.catalog);

/**
 * Para las rutas cuya página precisa el destino con sus datos (ficha, catálogo): hasta que la
 * página lo declare, el botón espera invisible. Sin esto, el primer cuadro mostraba el respaldo
 * de la ruta y luego cambiaba (WebKit, 22-dic).
 */
export const untilPageDeclares = (fallback: BackFallback): BackFallback => ({
  ...fallback,
  pending: true,
});

/**
 * ¿La entrada anterior del historial es del sitio? React Router numera sus entradas en
 * `history.state.idx`: 0 es la primera de esta pestaña (se entró directo); una recarga conserva
 * el número, así que después de recargar también se vuelve a la página anterior (decisión 2).
 */
export function hasInAppHistory(historyState: unknown): boolean {
  if (typeof historyState !== 'object' || historyState === null) return false;
  const idx = (historyState as { idx?: unknown }).idx;
  return typeof idx === 'number' && Number.isFinite(idx) && idx > 0;
}

export type BackAction = {
  kind: 'history' | 'fallback';
  /** Siempre el destino de respaldo: el enlace funciona también al abrirlo en otra pestaña. */
  to: string;
  text: string;
  /** Solo cuando el texto visible no basta (por el historial no se sabe qué página era). */
  ariaLabel: string | undefined;
};

export function resolveBack(inAppHistory: boolean, fallback: BackFallback): BackAction {
  if (inAppHistory) {
    return {
      kind: 'history',
      to: fallback.to,
      text: BACK_TEXTS.back,
      ariaLabel: BACK_TEXTS.previousPage,
    };
  }
  return { kind: 'fallback', to: fallback.to, text: fallback.label, ariaLabel: undefined };
}
