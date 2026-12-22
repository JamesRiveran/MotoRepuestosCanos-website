import { createContext, useContext, useEffect } from 'react';
import type { BackFallback } from './back-target';

/** La página actual cambia el destino de respaldo que declaró su ruta (ficha y catálogo). */
export const BackFallbackContext = createContext<((fallback: BackFallback | null) => void) | null>(
  null,
);

/**
 * Declara el destino de respaldo de la página según sus datos (p. ej. la categoría de la ficha).
 * Fuera de un diseño con botón «Volver» no hace nada.
 */
export function useBackFallback(fallback: BackFallback | null): void {
  const setFallback = useContext(BackFallbackContext);
  const to = fallback?.to;
  const label = fallback?.label;
  useEffect(() => {
    if (!setFallback || to === undefined || label === undefined) return;
    setFallback({ to, label });
    return () => setFallback(null);
  }, [setFallback, to, label]);
}
