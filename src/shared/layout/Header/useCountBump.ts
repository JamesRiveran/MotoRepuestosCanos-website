import { useState } from 'react';

/**
 * Cuántas veces subió `count` desde que se montó (fase 5): cambia solo cuando el número aumenta, no
 * al montar ni al bajar. Sirve de `key` para reiniciar una animación corta en cada aumento.
 */
export function useCountBump(count: number): number {
  const [state, setState] = useState({ count, bumps: 0 });
  if (count !== state.count) {
    const bumps = count > state.count ? state.bumps + 1 : state.bumps;
    setState({ count, bumps });
    return bumps;
  }
  return state.bumps;
}
