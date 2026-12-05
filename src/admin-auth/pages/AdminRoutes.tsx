import { Outlet } from 'react-router';
import { AdminSessionProvider } from '../hooks';
import { AdminShell } from './AdminShell';
import { RequireAdmin } from './RequireAdmin';

/** Ruta que da la sesión a todas las pantallas del panel. */
export function AdminSessionRoute() {
  return (
    <AdminSessionProvider>
      <Outlet />
    </AdminSessionProvider>
  );
}

/** Ruta de las pantallas protegidas: exige rol de administrador y monta la barra del panel. */
export function ProtectedShell() {
  return (
    <RequireAdmin>
      <AdminShell />
    </RequireAdmin>
  );
}
