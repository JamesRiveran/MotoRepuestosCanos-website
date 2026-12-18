import { canOpen, type PanelAccess, type PanelSection } from './panel-access';

/** Lo que una ruta del panel declara en `handle`: la sección que exige. */
export type PanelRouteHandle = { panelSection: PanelSection };

const sectionOf = (handle: unknown): PanelSection | null =>
  handle && typeof handle === 'object' && 'panelSection' in handle
    ? ((handle as PanelRouteHandle).panelSection ?? null)
    : null;

/** Qué muestra el marco del panel para la ruta actual (de la más externa a la más interna). */
export function panelView(
  access: PanelAccess,
  handles: readonly unknown[],
): 'content' | 'no-sections' | 'no-access' {
  if (access.role === 'employee' && access.modules.size === 0) return 'no-sections';
  const sections = handles.map(sectionOf).filter((s): s is PanelSection => s !== null);
  return sections.every((section) => canOpen(access, section)) ? 'content' : 'no-access';
}
