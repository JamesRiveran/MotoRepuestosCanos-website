import { Inbox, ShieldX } from 'lucide-react';
import { Outlet, useMatches, useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { ButtonLink, EmptyState } from '@/shared/ui';
import { AdminHeader } from '../components/AdminHeader/AdminHeader';
import { useAdminSession, usePanelAccess, useSignOut } from '../hooks';
import { canOpen, PANEL_TEXTS, panelView } from '../model';
import styles from './AdminShell.module.css';

function PanelContent() {
  const access = usePanelAccess();
  const view = panelView(
    access,
    useMatches().map((match) => match.handle),
  );
  if (view === 'no-sections') {
    return (
      <div className="container">
        <EmptyState
          icon={<Inbox size={32} />}
          title={PANEL_TEXTS.noSections.title}
          description={PANEL_TEXTS.noSections.description}
        />
      </div>
    );
  }
  if (view === 'no-access') {
    return (
      <div className="container">
        <title>Sin acceso · Motorepuestos Canos</title>
        <EmptyState
          icon={<ShieldX size={32} />}
          title={PANEL_TEXTS.noAccess.title}
          description={PANEL_TEXTS.noAccess.description}
          action={<ButtonLink to={routes.admin}>{PANEL_TEXTS.noAccess.back}</ButtonLink>}
        />
      </div>
    );
  }
  return <Outlet />;
}

/** Marco de las pantallas del panel: barra superior y contenido. Va dentro de `RequirePanel`. */
export function AdminShell() {
  const session = useAdminSession();
  const access = usePanelAccess();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const links = [
    ...(canOpen(access, 'productos.ver') ? [{ to: routes.admin, label: 'Productos' }] : []),
    ...(canOpen(access, 'accesos') ? [{ to: routes.adminAccess, label: 'Accesos' }] : []),
  ];

  return (
    <div className={styles.shell}>
      <AdminHeader
        email={session.user?.email ?? null}
        links={links}
        signingOut={signOut.isPending}
        onSignOut={() =>
          signOut.mutate(undefined, {
            onSettled: () => navigate(routes.adminLogin, { replace: true }),
          })
        }
      />
      <main id="contenido" className={styles.main} tabIndex={-1}>
        <PanelContent />
      </main>
    </div>
  );
}
