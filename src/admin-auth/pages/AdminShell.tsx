import { Outlet, useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { AdminHeader } from '../components/AdminHeader/AdminHeader';
import { useAdminSession, useSignOut } from '../hooks';
import styles from './AdminShell.module.css';

/** Marco de las pantallas del panel: barra superior y contenido. Va dentro de `RequireAdmin`. */
export function AdminShell() {
  const session = useAdminSession();
  const signOut = useSignOut();
  const navigate = useNavigate();

  return (
    <div className={styles.shell}>
      <AdminHeader
        email={session.user?.email ?? null}
        signingOut={signOut.isPending}
        onSignOut={() =>
          signOut.mutate(undefined, {
            onSettled: () => navigate(routes.adminLogin, { replace: true }),
          })
        }
      />
      <main id="contenido" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
