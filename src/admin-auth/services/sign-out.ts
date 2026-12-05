import { getSupabase } from '@/shared/supabase';

/** Cierra la sesión en este navegador. */
export async function signOut(): Promise<void> {
  const supabase = await getSupabase();
  await supabase.auth.signOut({ scope: 'local' });
}
