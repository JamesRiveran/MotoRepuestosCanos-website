import { createContext, useContext, useEffect } from 'react';
import type { PageBackFallback } from './back-target';

/** La página actual cambia el destino de respaldo que declaró su ruta (ficha y catálogo). */
export const BackFallbackContext = createContext<((fallback: PageBackFallback) => void) | null>(
  null,
);

/**
 * Declara el destino de respaldo de la página según sus datos (p. ej. la categoría de la ficha);
 * `'pending'` mientras esos datos cargan. Fuera de un diseño con botón «Volver» no hace nada.
 */
export function useBackFallback(fallback: PageBackFallback): void {
  const setFallback = useContext(BackFallbackContext);
  const pending = fallback === 'pending';
  const to = pending ? undefined : fallback?.to;
  const label = pending ? undefined : fallback?.label;
  useEffect(() => {
    if (!setFallback) return;
    if (pending) {
      setFallback('pending');
    } else if (to !== undefined && label !== undefined) {
      setFallback({ to, label });
    } else {
      return;
    }
    return () => setFallback(null);
  }, [setFallback, pending, to, label]);
}
