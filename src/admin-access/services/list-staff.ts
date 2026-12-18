import { isPanelModule } from '@/admin-auth';
import { getSupabase } from '@/shared/supabase';
import { StaffRequestError, type StaffMember } from '../model';

/** Empleados con correo, estado, último ingreso y módulos (solo administrador). */
export async function listStaff(): Promise<StaffMember[]> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc('admin_list_staff');
  if (error) throw new StaffRequestError(error.code === '42501' ? 'solo_administrador' : 'error');
  return (data ?? []).map((row) => ({
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    active: row.active,
    mustChangePassword: row.must_change_password,
    // Los tipos generados no saben que es null si nunca ingresó
    lastSignInAt: (row.last_sign_in_at as string | null) ?? null,
    createdAt: row.created_at,
    modules: (row.modules ?? []).filter(isPanelModule),
  }));
}
