import { useLayoutEffect, type RefObject } from 'react';

/** Variable CSS con el alto del encabezado fijo; la usa la franja del botón «Volver» (RF-52). */
export const HEADER_OFFSET_VAR = '--header-offset';

/**
 * Publica en `<html>` el alto real del encabezado (cambia con el ancho de la pantalla y el
 * tamaño de letra), para que lo que se fija debajo de él no quede tapado ni deje un hueco.
 */
export function useHeaderOffset(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const header = ref.current;
    if (!header) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty(HEADER_OFFSET_VAR, `${header.getBoundingClientRect().height}px`);
    publish();
    if (typeof ResizeObserver === 'undefined')
      return () => root.style.removeProperty(HEADER_OFFSET_VAR);
    const observer = new ResizeObserver(publish);
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty(HEADER_OFFSET_VAR);
    };
  }, [ref]);
}
