/** Mínimo de caracteres para buscar desde la lupa del encabezado. */
export const QUICK_SEARCH_MIN_LENGTH = 2;

export type QuickSearchStatus = 'idle' | 'loading' | 'error' | 'empty' | 'ready';

export type QuickSearchState = {
  /** Texto escrito, sin espacios a los lados. */
  term: string;
  /** El texto aún no se ha consultado (retardo de escritura). */
  pending: boolean;
  isFetching: boolean;
  isError: boolean;
  resultCount: number;
  total: number;
};

/** Qué mostrar en el panel de la lupa (RF-46). */
export function quickSearchStatus(state: QuickSearchState): QuickSearchStatus {
  if (state.term.length < QUICK_SEARCH_MIN_LENGTH) return 'idle';
  if (state.pending || (state.isFetching && state.resultCount === 0)) return 'loading';
  if (state.isError) return 'error';
  return state.total === 0 ? 'empty' : 'ready';
}
