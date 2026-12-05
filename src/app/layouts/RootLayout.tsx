import { Outlet } from 'react-router';
import { AuthCallbackRedirect } from '@/admin-auth';

/** Raíz de todas las rutas: atiende los enlaces de los correos de autenticación. */
export function RootLayout() {
  return (
    <>
      <AuthCallbackRedirect />
      <Outlet />
    </>
  );
}
