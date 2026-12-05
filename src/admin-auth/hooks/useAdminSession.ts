import { useContext } from 'react';
import { SessionContext, type AdminSession } from './session-context';

export function useAdminSession(): AdminSession {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useAdminSession necesita <AdminSessionProvider>.');
  return session;
}
