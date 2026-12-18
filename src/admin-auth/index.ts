export { AuthCallbackRedirect } from './pages/AuthCallbackRedirect';

/*
 * Roles del panel (v2.14), para los demás módulos del panel. Se importan los archivos directos
 * (no los índices de model/ y hooks/) para no arrastrar Zod ni los servicios al paquete inicial.
 */
export { usePanelAccess } from './hooks/panel-access-context';
export {
  canOpen,
  isPanelModule,
  MODULE_INFO,
  PANEL_MODULES,
  type PanelAccess,
  type PanelModule,
  type PanelSection,
} from './model/panel-access';
export type { PanelRouteHandle } from './model/panel-route';

/** Pantallas del panel y su proveedor de sesión, en carga diferida (fuera del paquete inicial). */
export const loadAdminScreens = () => import('./admin-screens');
