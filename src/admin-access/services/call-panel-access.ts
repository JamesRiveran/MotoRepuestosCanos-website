import { FunctionsHttpError } from '@supabase/supabase-js';
import { getSupabase } from '@/shared/supabase';
import { StaffRequestError, toStaffErrorCode, type StaffMode } from '../model';

/*
 * Lo que toca Supabase Auth en «Accesos» pasa por la Edge Function panel-accesos: crear cuentas y
 * mandar invitaciones necesita la clave secreta, que vive solo en Supabase.
 */
const FUNCTION = 'panel-accesos';

type Body =
  | { action: 'crear'; email: string; displayName: string; mode: StaffMode }
  | { action: 'desactivar' | 'reactivar' | 'retirar'; userId: string };

async function call<T>(body: Body): Promise<T> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.functions.invoke<T>(FUNCTION, { body });
  if (!error && data) return data;
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const payload = (await response.json().catch(() => null)) as { error?: unknown } | null;
    throw new StaffRequestError(toStaffErrorCode(payload?.error));
  }
  throw new StaffRequestError(error ? 'red' : 'error');
}

export type CreatedStaff = { userId: string; mode: StaffMode; temporaryPassword?: string };

/** Alta: por invitación (manda el correo) o con contraseña temporal (la devuelve una sola vez). */
export function createStaff(input: {
  email: string;
  displayName: string;
  mode: StaffMode;
}): Promise<CreatedStaff> {
  return call<CreatedStaff>({ action: 'crear', ...input });
}

/** Desactivar o reactivar (bandera en la base y bloqueo en Auth). */
export async function setStaffActive(userId: string, active: boolean): Promise<void> {
  await call({ action: active ? 'reactivar' : 'desactivar', userId });
}

/** Retirar: borra la cuenta (sus permisos se borran con ella; los productos no cambian). */
export async function removeStaff(userId: string): Promise<void> {
  await call({ action: 'retirar', userId });
}
