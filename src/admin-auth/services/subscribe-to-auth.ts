import { getSupabase } from '@/shared/supabase';
import type { AdminUser } from '../model';
import { toAdminUser } from './to-admin-user';

/**
 * Avisa cada vez que la sesión cambia (inicio, cierre, renovación). Devuelve cómo cancelar.
 * El cliente se carga en diferido: si se cancela antes de que llegue, no se suscribe.
 */
export function subscribeToAuth(listener: (user: AdminUser | null) => void): () => void {
  let cancelled = false;
  let unsubscribe: (() => void) | null = null;
  void getSupabase().then((supabase) => {
    if (cancelled) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      listener(toAdminUser(session?.user));
    });
    unsubscribe = () => data.subscription.unsubscribe();
  });
  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}
