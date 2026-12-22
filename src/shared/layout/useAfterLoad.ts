import { useEffect, useState } from 'react';

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * `true` cuando pasaron `delayMs` desde el fin del evento `load` y el navegador quedó libre. Sirve para
 * que un adorno (el plateado con destello de las redes, v2.18) no compita con el primer pintado.
 * En esta SPA `load` llega antes de que React pinte, por eso hace falta el margen.
 */
export function useAfterLoad(delayMs = 0): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const win = window as IdleWindow;
    let idle: number | undefined;
    let timer: number | undefined;
    const schedule = () => {
      // Cuenta desde el fin de la carga: lo que se monta después (el menú móvil) no vuelve a esperar
      const navigation = performance.getEntriesByType?.('navigation')[0] as
        PerformanceNavigationTiming | undefined;
      const now = performance.now();
      const loadedAt = navigation && navigation.loadEventEnd > 0 ? navigation.loadEventEnd : now;
      const wait = Math.max(0, delayMs - (now - loadedAt));
      timer = window.setTimeout(() => {
        if (win.requestIdleCallback) {
          idle = win.requestIdleCallback(() => setReady(true), { timeout: 2000 });
        } else setReady(true);
      }, wait);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      window.removeEventListener('load', schedule);
      if (idle !== undefined) win.cancelIdleCallback?.(idle);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [delayMs]);

  return ready;
}
