import { useAuthCallbackRedirect } from '../hooks';

/** Se monta una vez en la raíz: si el sitio se abrió desde un correo de autenticación, redirige. */
export function AuthCallbackRedirect() {
  useAuthCallbackRedirect();
  return null;
}
