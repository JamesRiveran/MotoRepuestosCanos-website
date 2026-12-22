/** Aviso de cambios sin guardar del formulario de producto (requerimientos v2.17, aprobado el 21-dic). */
export const UNSAVED_CHANGES_TEXTS = {
  title: '¿Salir sin guardar?',
  body: 'Tienes cambios sin guardar en este producto. Si sales, se pierden.',
  stay: 'Seguir editando',
  leave: 'Salir sin guardar',
} as const;

/**
 * ¿Se avisa antes de esta navegación? Solo si hay cambios sin guardar y se va a otra página: los
 * cambios de la búsqueda o del estado en la misma ruta no se pierden.
 */
export function blocksLeaving(
  hasUnsavedChanges: boolean,
  currentPathname: string,
  nextPathname: string,
): boolean {
  return hasUnsavedChanges && currentPathname !== nextPathname;
}
