/** Usuario con sesión, reducido a lo que necesita el panel. */
export type AdminUser = {
  id: string;
  email: string | null;
  /** `app_metadata.role === 'admin'`. Solo decide qué pantallas se muestran: la seguridad está en RLS. */
  isAdmin: boolean;
};

/** El rol vive en `app_metadata`, que el usuario no puede modificar (lo asigna la base). */
export function hasAdminRole(appMetadata: Record<string, unknown> | null | undefined): boolean {
  return appMetadata?.role === 'admin';
}
