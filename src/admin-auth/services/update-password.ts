import { getSupabase } from '@/shared/supabase';
import { AuthFailure, type AdminUser } from '../model';
import { toAdminUser, toAuthFailure } from './to-admin-user';

/**
 * Define la contraseña de la sesión abierta por el enlace de invitación o recuperación.
 * Después renueva la sesión para traer el rol que la base asignó al confirmar el correo.
 */
export async function updatePassword(password: string): Promise<AdminUser> {
  const supabase = await getSupabase();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw toAuthFailure(error);

  const { data, error: refreshError } = await supabase.auth.refreshSession();
  if (refreshError) throw toAuthFailure(refreshError);
  const user = toAdminUser(data.user);
  if (!user) throw new AuthFailure('session_missing');
  return user;
}
