import { createContext, useContext } from 'react';
import type { PanelAccess } from '../model';

/** Lo que puede hacer quien tiene sesión en el panel (lo da `RequirePanel`). */
export const PanelAccessContext = createContext<PanelAccess | null>(null);

/**
 * Módulos de quien usa el panel, para mostrar u ocultar acciones. Solo comodidad: la base y el
 * Worker rechazan lo que no corresponde aunque la pantalla lo mostrara.
 */
export function usePanelAccess(): PanelAccess {
  const access = useContext(PanelAccessContext);
  if (!access) throw new Error('usePanelAccess necesita estar dentro del panel (RequirePanel).');
  return access;
}
