import type { AuthError, User } from '@supabase/supabase-js';
import { AuthFailure, panelRole, type AdminUser } from '../model';

/** Reduce el usuario de Supabase a lo que usa el panel. */
export function toAdminUser(user: User | null | undefined): AdminUser | null {
  if (!user) return null;
  const role = panelRole(user.app_metadata);
  return { id: user.id, email: user.email ?? null, role, isAdmin: role === 'admin' };
}

/** Convierte un error de Supabase Auth en `AuthFailure` con un código estable. */
export function toAuthFailure(error: AuthError): AuthFailure {
  const code =
    error.code ??
    (error.status === 0 || error.name === 'AuthRetryableFetchError' ? 'network' : 'unknown');
  return new AuthFailure(code, error.message);
}
