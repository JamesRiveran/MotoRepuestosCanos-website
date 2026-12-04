import { Outlet } from 'react-router';
import styles from './AdminLayout.module.css';

/** Estructura mínima del panel. La barra lateral y la guardia de rol llegan en la fase 6. */
export function AdminLayout() {
  return (
    <div className={styles.layout}>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
