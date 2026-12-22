import { Outlet, ScrollRestoration } from 'react-router';
import styles from './AdminLayout.module.css';

/**
 * Marco de las rutas de /admin. La sesión (`AdminSessionProvider`) la agrega la ruta al cargar
 * las pantallas del panel en diferido; las protegidas van dentro de `RequireAdmin`.
 */
export function AdminLayout() {
  return (
    <div className={styles.layout}>
      <Outlet />
      {/* Al volver con «Volver» o el «atrás» del navegador se recupera la posición (RF-52) */}
      <ScrollRestoration />
    </div>
  );
}
