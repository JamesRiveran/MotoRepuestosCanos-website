import { getSupabase } from '@/shared/supabase';

/**
 * Deja que el cliente lea la sesión que trae el enlace del correo (está en la URL) antes de
 * cambiar de página: el cliente se carga en diferido y, si se navegara antes, la URL se perdería.
 */
export async function consumeAuthCallbackSession(): Promise<void> {
  const supabase = await getSupabase();
  await supabase.auth.getSession();
}
