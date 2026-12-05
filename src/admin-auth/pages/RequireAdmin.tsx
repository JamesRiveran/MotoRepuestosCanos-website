import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { routes } from '@/shared/config';
import { AccessDenied } from '../components/AccessDenied/AccessDenied';
import { SessionLoading } from '../components/SessionLoading/SessionLoading';
import { useAdminSession, useSignOut } from '../hooks';

/**
 * Guardia de las pantallas del panel: sin sesión lleva al ingreso; con sesión sin rol muestra
 * «Acceso denegado» (RF-34). Solo es comodidad: la protección real está en RLS (RN-15).
 */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const session = useAdminSession();
  const signOut = useSignOut();
  const location = useLocation();

  if (session.status === 'loading') return <SessionLoading />;
  if (session.status === 'signed-out') {
    return (
      <Navigate
        to={routes.adminLogin}
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }
  if (!session.user.isAdmin) {
    return (
      <AccessDenied
        email={session.user.email}
        signingOut={signOut.isPending}
        onSignOut={() => signOut.mutate()}
      />
    );
  }
  return children;
}
