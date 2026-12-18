import { getSupabase } from '@/shared/supabase';
import { isPanelModule, type StaffProfile } from '../model';

/**
 * Ficha del empleado con sesión: estado y módulos activos (RLS: cada uno lee solo la suya).
 * null si la cuenta tiene rol de empleado pero no tiene ficha (se trata como acceso desactivado).
 */
export async function getStaffProfile(userId: string): Promise<StaffProfile | null> {
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from('staff_members')
    .select('display_name, active, must_change_password, staff_permissions(module)')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    displayName: data.display_name,
    active: data.active,
    mustChangePassword: data.must_change_password,
    modules: data.staff_permissions.map((p) => p.module).filter(isPanelModule),
  };
}
