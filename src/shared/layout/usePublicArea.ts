import { useLayoutEffect } from 'react';

/**
 * Marca `<html data-area="public">` mientras se ve el sitio público (rediseño, requerimientos
 * v2.22): `tokens.css` activa ahí las variables de componente (botones en píldora con degradado,
 * campos en píldora) y el panel /admin conserva su estilo. Va en `useLayoutEffect` para que el
 * primer pintado ya salga con el estilo público; los diálogos, que se montan en `body`, también
 * lo toman.
 */
export function usePublicArea() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.area = 'public';
    return () => {
      delete root.dataset.area;
    };
  }, []);
}
