import { useCallback, useEffect, useState } from 'react';

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/**
 * Estado del carrusel: diapositiva actual, avance automático y pausa.
 * El avance se detiene si la persona lo pausa, si pasa el puntero o el foco por encima
 * (`hold`) o si pidió reducir el movimiento. Con una sola diapositiva no avanza.
 */
export function useCarousel(count: number, intervalMs = 7000) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [held, setHeld] = useState(false);

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);
  const next = useCallback(() => go(index + 1), [go, index]);
  const previous = useCallback(() => go(index - 1), [go, index]);

  const playing = count > 1 && !paused && !held;

  // Cada slide se queda intervalMs completos, también el que la persona eligió o deslizó con el dedo
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % count), intervalMs);
    return () => window.clearTimeout(timer);
  }, [playing, count, intervalMs, index]);

  return {
    index,
    playing,
    paused,
    go,
    next,
    previous,
    togglePaused: () => setPaused((value) => !value),
    hold: (value: boolean) => setHeld(value),
  };
}
