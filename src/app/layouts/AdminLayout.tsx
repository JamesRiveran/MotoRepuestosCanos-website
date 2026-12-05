import { Outlet } from 'react-router';
import styles from './AdminLayout.module.css';

/**
 * Marco de las rutas de /admin. La sesión (`AdminSessionProvider`) la agrega la ruta al cargar
 * las pantallas del panel en diferido; las protegidas van dentro de `RequireAdmin`.
 */
export function AdminLayout() {
  return (
    <div className={styles.layout}>
      <Outlet />
    </div>
  );
}
