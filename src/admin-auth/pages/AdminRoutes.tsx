import { Outlet } from 'react-router';
import { AdminSessionProvider } from '../hooks';
import { AdminShell } from './AdminShell';
import { RequirePanel } from './RequirePanel';

/** Ruta que da la sesión a todas las pantallas del panel. */
export function AdminSessionRoute() {
  return (
    <AdminSessionProvider>
      <Outlet />
    </AdminSessionProvider>
  );
}

/** Ruta de las pantallas protegidas: exige un rol del panel y monta la barra del panel. */
export function ProtectedShell() {
  return (
    <RequirePanel>
      <AdminShell />
    </RequirePanel>
  );
}
