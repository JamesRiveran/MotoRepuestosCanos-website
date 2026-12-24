import { useCallback, useEffect, useRef } from 'react';

/** Sin `scrollend` (Safari antes de la 26): se espera esta pausa sin desplazamiento. */
const SCROLL_SETTLE_MS = 150;

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/**
 * Riel del carrusel con `scroll-snap` (AV2, v2.25): con el dedo se desliza de un slide al siguiente
 * y el carrusel se entera del slide en que quedó; con las flechas, los puntos o el avance automático
 * el riel se desplaza hasta el slide elegido (sin animación con movimiento reducido).
 *
 * El slide se lee solo cuando el desplazamiento terminó (`scrollend`: el dedo se levantó y el
 * ajuste del snap acabó). Leerlo antes, en una pausa del arrastre, movía el riel debajo del dedo y
 * podía dejarlo a medio camino entre dos slides.
 */
export function useSnapTrack(index: number, onSettle: (index: number) => void) {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const slide = track?.children[index] as HTMLElement | undefined;
    if (!track || !slide) return;
    const left = slide.offsetLeft;
    if (Math.abs(track.scrollLeft - left) < 2) return;
    track.scrollTo?.({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [index]);

  const settle = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    onSettle(Math.round(track.scrollLeft / track.clientWidth));
  }, [onSettle]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if ('onscrollend' in window) {
      track.addEventListener('scrollend', settle);
      return () => track.removeEventListener('scrollend', settle);
    }
    // Respaldo: una pausa sin desplazamiento y sin el dedo apoyado
    let timer: number | undefined;
    let touching = false;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!touching) settle();
      }, SCROLL_SETTLE_MS);
    };
    const onTouchStart = () => {
      touching = true;
      window.clearTimeout(timer);
    };
    const onTouchEnd = () => {
      touching = false;
      schedule();
    };
    track.addEventListener('scroll', schedule, { passive: true });
    track.addEventListener('touchstart', onTouchStart, { passive: true });
    track.addEventListener('touchend', onTouchEnd, { passive: true });
    track.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      window.clearTimeout(timer);
      track.removeEventListener('scroll', schedule);
      track.removeEventListener('touchstart', onTouchStart);
      track.removeEventListener('touchend', onTouchEnd);
      track.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [settle]);

  return { trackRef };
}
