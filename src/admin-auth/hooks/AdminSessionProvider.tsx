import { useEffect, useState, type ReactNode } from 'react';
import type { AdminUser } from '../model';
import { getCurrentUser, subscribeToAuth } from '../services';
import { SessionContext, type AdminSession } from './session-context';

const toSession = (user: AdminUser | null): AdminSession =>
  user ? { status: 'signed-in', user } : { status: 'signed-out', user: null };

/** Sesión del panel: la lee al entrar y la mantiene al día con los cambios de Supabase Auth. */
export function AdminSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession>({ status: 'loading', user: null });

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => active && setSession(toSession(user)))
      .catch(() => active && setSession(toSession(null)));
    const unsubscribe = subscribeToAuth((user) => active && setSession(toSession(user)));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}
