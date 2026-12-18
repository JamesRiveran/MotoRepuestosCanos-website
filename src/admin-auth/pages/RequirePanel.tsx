import { CloudOff, UserX } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { routes } from '@/shared/config';
import { Button } from '@/shared/ui';
import { AccessDenied } from '../components/AccessDenied/AccessDenied';
import { PanelNotice } from '../components/PanelNotice/PanelNotice';
import { SessionLoading } from '../components/SessionLoading/SessionLoading';
import { PanelAccessContext, useAdminSession, useSignOut, useStaffProfile } from '../hooks';
import { ADMIN_ACCESS, PANEL_TEXTS, type PanelAccess } from '../model';

/** Empleado: su ficha decide si entra, si debe cambiar la contraseña y qué módulos ve. */
function EmployeeGate({ userId, children }: { userId: string; children: ReactNode }) {
  const profile = useStaffProfile(userId, true);
  const signOut = useSignOut();
  const data = profile.data;
  const access = useMemo<PanelAccess | null>(
    () => (data ? { role: 'employee', modules: new Set(data.modules) } : null),
    [data],
  );
  const leave = { onSignOut: () => signOut.mutate(), signingOut: signOut.isPending };

  if (profile.isPending) return <SessionLoading />;
  if (profile.isError) {
    return (
      <PanelNotice
        icon={<CloudOff size={32} />}
        title={PANEL_TEXTS.loadError.title}
        description={PANEL_TEXTS.loadError.description}
        action={<Button onClick={() => profile.refetch()}>{PANEL_TEXTS.loadError.retry}</Button>}
        {...leave}
      />
    );
  }
  if (!data || !data.active || !access) {
    return (
      <PanelNotice
        icon={<UserX size={32} />}
        title={PANEL_TEXTS.deactivated.title}
        description={PANEL_TEXTS.deactivated.description}
        {...leave}
      />
    );
  }
  if (data.mustChangePassword) {
    return <Navigate to={routes.adminSetPassword} replace state={{ forced: true }} />;
  }
  return <PanelAccessContext.Provider value={access}>{children}</PanelAccessContext.Provider>;
}

/**
 * Guardia de las pantallas del panel: sin sesión lleva al ingreso; con sesión sin rol del panel
 * muestra «Acceso denegado» (RF-34). El administrador entra con todo; un empleado, con sus
 * módulos. Solo es comodidad: la protección real está en RLS y en el Worker (RN-15).
 */
export function RequirePanel({ children }: { children: ReactNode }) {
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
  if (!session.user.role) {
    return (
      <AccessDenied
        email={session.user.email}
        signingOut={signOut.isPending}
        onSignOut={() => signOut.mutate()}
      />
    );
  }
  if (session.user.role === 'employee') {
    return <EmployeeGate userId={session.user.id}>{children}</EmployeeGate>;
  }
  return <PanelAccessContext.Provider value={ADMIN_ACCESS}>{children}</PanelAccessContext.Provider>;
}
