import { getSupabase } from '@/shared/supabase';
import { AuthFailure, type AdminUser } from '../model';
import { toAdminUser, toAuthFailure } from './to-admin-user';

/** Inicia sesión con correo y contraseña (RF-34). No hay registro público (RF-35). */
export async function signInWithPassword(email: string, password: string): Promise<AdminUser> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw toAuthFailure(error);
  const user = toAdminUser(data.user);
  if (!user) throw new AuthFailure('unknown');
  return user;
}
