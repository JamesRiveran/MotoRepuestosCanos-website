import type { SkeletonState } from './useSkeletonVisibility';

/**
 * Atributos de la zona que carga: `aria-busy` y, con `label` (solo textos ya aprobados), el aviso
 * para lectores de pantalla. `data-skeleton` hace transparente el skeleton en los primeros 200 ms.
 */
export function skeletonZone(state: SkeletonState, label?: string) {
  if (state === null) return {};
  return {
    'aria-busy': true,
    'data-skeleton': state,
    ...(label ? { role: 'status', 'aria-label': label } : {}),
  } as const;
}
