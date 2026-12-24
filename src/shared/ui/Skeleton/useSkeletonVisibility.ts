import { useIsRestoring } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

/** Una carga más corta que esto no muestra el skeleton (evita un destello). */
export const SKELETON_DELAY_MS = 200;
/** Una vez visible, el skeleton dura al menos esto (no parpadea). */
export const SKELETON_MIN_VISIBLE_MS = 400;

/**
 * - `null`: no hay nada que esperar; se dibuja el contenido.
 * - `'waiting'`: carga hace menos de 200 ms; la estructura del skeleton se dibuja transparente
 *   (reserva el espacio desde el primer cuadro: CLS 0, sin destello).
 * - `'visible'`: el skeleton se ve.
 */
export type SkeletonState = 'waiting' | 'visible' | null;

type Phase = 'idle' | 'waiting' | 'visible' | 'holding';

/**
 * Estado del skeleton de una zona que carga (requerimientos v2.24). Si los datos ya están (caché
 * guardada), `loading` llega en `false` y nunca hay skeleton; mientras TanStack Query recupera esa
 * caché (`useIsRestoring`), el skeleton espera sin verse: lo guardado entra directo. Si la carga termina con el skeleton
 * visible hace menos de 400 ms, se mantiene hasta cumplirlos.
 */
export function useSkeletonVisibility(
  loading: boolean,
  { delay = SKELETON_DELAY_MS, minVisible = SKELETON_MIN_VISIBLE_MS } = {},
): SkeletonState {
  const [phase, setPhase] = useState<Phase>(loading ? 'waiting' : 'idle');
  const shownAt = useRef(0);
  const restoring = useIsRestoring();

  // Ajuste durante el render (sin efecto): empieza o termina una carga
  if (loading && phase === 'idle') setPhase('waiting');
  if (!loading && phase === 'waiting') setPhase('idle');
  if (!loading && phase === 'visible') setPhase('holding');
  if (loading && phase === 'holding') setPhase('visible');

  useEffect(() => {
    if (phase === 'waiting' && !restoring) {
      const timer = setTimeout(() => {
        shownAt.current = Date.now();
        setPhase('visible');
      }, delay);
      return () => clearTimeout(timer);
    }
    if (phase === 'holding') {
      const left = Math.max(0, minVisible - (Date.now() - shownAt.current));
      const timer = setTimeout(() => setPhase('idle'), left);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [phase, delay, minVisible, restoring]);

  if (phase === 'idle') return null;
  return phase === 'waiting' ? 'waiting' : 'visible';
}
