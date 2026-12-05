import { supabase } from '@/shared/supabase';

/** Cierra la sesión en este navegador. */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: 'local' });
}
