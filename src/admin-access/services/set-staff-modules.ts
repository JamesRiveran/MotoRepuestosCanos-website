import { isPanelModule, type PanelModule } from '@/admin-auth';
import { getSupabase } from '@/shared/supabase';
import { StaffRequestError } from '../model';

/** Deja exactamente estos módulos al empleado. Devuelve los que quedaron (la base agrega «Ver»). */
export async function setStaffModules(
  userId: string,
  modules: readonly PanelModule[],
): Promise<PanelModule[]> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc('admin_set_staff_modules', {
    p_user_id: userId,
    p_modules: [...modules],
  });
  if (error) {
    const code =
      error.code === '42501'
        ? 'solo_administrador'
        : error.code === 'P0002'
          ? 'no_encontrado'
          : 'error';
    throw new StaffRequestError(code);
  }
  return (data ?? []).filter(isPanelModule);
}
