import { supabase } from '@/shared/supabase';
import type { AdminUser } from '../model';
import { toAdminUser } from './to-admin-user';

/** Avisa cada vez que la sesión cambia (inicio, cierre, renovación). Devuelve cómo cancelar. */
export function subscribeToAuth(listener: (user: AdminUser | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    listener(toAdminUser(session?.user));
  });
  return () => data.subscription.unsubscribe();
}
