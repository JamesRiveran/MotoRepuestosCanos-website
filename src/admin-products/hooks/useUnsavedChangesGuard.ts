import { useEffect, type RefObject } from 'react';
import { useBlocker } from 'react-router';
import { blocksLeaving } from '../model';

/**
 * Avisa antes de salir del formulario con cambios sin guardar (v2.17): dentro del panel
 * («Volver», «Cancelar», la barra o el «atrás» del navegador) con el diálogo propio; al recargar o
 * cerrar la pestaña, con el aviso del navegador. `saved` deja pasar la navegación que sigue a
 * guardar bien, antes de que el formulario se entere de que ya no tiene cambios.
 */
export function useUnsavedChangesGuard(hasUnsavedChanges: boolean, saved: RefObject<boolean>) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !saved.current &&
      blocksLeaving(hasUnsavedChanges, currentLocation.pathname, nextLocation.pathname),
  );

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsavedChanges]);

  return {
    asking: blocker.state === 'blocked',
    stay: () => blocker.reset?.(),
    leave: () => blocker.proceed?.(),
  };
}
