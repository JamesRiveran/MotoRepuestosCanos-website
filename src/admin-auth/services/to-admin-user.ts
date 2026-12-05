import type { AuthError, User } from '@supabase/supabase-js';
import { AuthFailure, hasAdminRole, type AdminUser } from '../model';

/** Reduce el usuario de Supabase a lo que usa el panel. */
export function toAdminUser(user: User | null | undefined): AdminUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? null, isAdmin: hasAdminRole(user.app_metadata) };
}

/** Convierte un error de Supabase Auth en `AuthFailure` con un código estable. */
export function toAuthFailure(error: AuthError): AuthFailure {
  const code =
    error.code ??
    (error.status === 0 || error.name === 'AuthRetryableFetchError' ? 'network' : 'unknown');
  return new AuthFailure(code, error.message);
}
