import { routes } from '@/shared/config';
import { getSupabase } from '@/shared/supabase';
import { toAuthFailure } from './to-admin-user';

/**
 * Envía el correo para definir una nueva contraseña. El enlace vuelve a `/admin/definir-clave`.
 * Supabase no revela si el correo existe; la pantalla tampoco.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}${routes.adminSetPassword}`,
  });
  if (error) throw toAuthFailure(error);
}
