import { useEffect, useState } from 'react';

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * `true` cuando pasaron `delayMs` desde el evento `load` y el navegador quedó libre. Sirve para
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
      timer = window.setTimeout(() => {
        if (win.requestIdleCallback) {
          idle = win.requestIdleCallback(() => setReady(true), { timeout: 2000 });
        } else setReady(true);
      }, delayMs);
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
