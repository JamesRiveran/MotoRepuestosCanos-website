import { Outlet } from 'react-router';
import { AdminSessionProvider } from '@/admin-auth';
import styles from './AdminLayout.module.css';

/** Rutas de /admin: comparten la sesión. Las pantallas protegidas van dentro de `RequireAdmin`. */
export function AdminLayout() {
  return (
    <AdminSessionProvider>
      <div className={styles.layout}>
        <Outlet />
      </div>
    </AdminSessionProvider>
  );
}
