import { panelRole, type PanelRole } from './panel-access';

/** Usuario con sesión, reducido a lo que necesita el panel. */
export type AdminUser = {
  id: string;
  email: string | null;
  /** Rol del panel (`app_metadata.role`), o null si la cuenta no tiene acceso. */
  role: PanelRole | null;
  /** `role === 'admin'`. Solo decide qué pantallas se muestran: la seguridad está en RLS. */
  isAdmin: boolean;
};

export function hasAdminRole(appMetadata: Record<string, unknown> | null | undefined): boolean {
  return panelRole(appMetadata) === 'admin';
}
