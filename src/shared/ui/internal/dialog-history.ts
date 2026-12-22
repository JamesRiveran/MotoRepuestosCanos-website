/**
 * Diálogos que se cierran con el «atrás» del teléfono o del navegador (RF-52, v2.17). Al abrir,
 * el diálogo agrega al historial una entrada con la misma URL y esta marca en su estado; el
 * «atrás» la quita y el diálogo se cierra en vez de cambiar de página.
 */
export const DIALOG_HISTORY_KEY = 'canosDialog';

/** Diálogos abiertos con la marca (para saltar las entradas que quedaron huérfanas). */
export const openHistoryDialogs = new Set<string>();

type State = Record<string, unknown>;
const asState = (state: unknown): State =>
  typeof state === 'object' && state !== null ? (state as State) : {};

/** Id del diálogo dueño de la entrada, o `undefined` si la entrada no es de un diálogo. */
export function dialogMark(state: unknown): string | undefined {
  const mark = asState(state)[DIALOG_HISTORY_KEY];
  return typeof mark === 'string' ? mark : undefined;
}

export const withDialogMark = (state: unknown, id: string): State => ({
  ...asState(state),
  [DIALOG_HISTORY_KEY]: id,
});

export function withoutDialogMark(state: unknown): State | null {
  const rest = { ...asState(state) };
  delete rest[DIALOG_HISTORY_KEY];
  return Object.keys(rest).length > 0 ? rest : null;
}

/**
 * Opciones para cambiar la URL con un diálogo abierto (p. ej. los filtros del móvil): reemplazan
 * su entrada y conservan la marca, para que el «atrás» siga cerrando el diálogo.
 */
export function dialogAwareNavigation(state: unknown): { replace?: true; state?: State } {
  return dialogMark(state) === undefined ? {} : { replace: true, state: asState(state) };
}

export const urlOf = (location: { pathname: string; search: string; hash: string }) =>
  `${location.pathname}${location.search}${location.hash}`;
