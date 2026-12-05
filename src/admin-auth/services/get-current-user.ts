import { getSupabase } from '@/shared/supabase';
import type { AdminUser } from '../model';
import { toAdminUser } from './to-admin-user';

/** Usuario de la sesión guardada (o la que trae el enlace de un correo). */
export async function getCurrentUser(): Promise<AdminUser | null> {
  const supabase = await getSupabase();
  const { data } = await supabase.auth.getSession();
  return toAdminUser(data.session?.user);
}
