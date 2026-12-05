// Import directo (sin el índice de hooks/): esto va en el paquete inicial y no debe traer el panel
import { useAuthCallbackRedirect } from '../hooks/useAuthCallbackRedirect';

/** Se monta una vez en la raíz: si el sitio se abrió desde un correo de autenticación, redirige. */
export function AuthCallbackRedirect() {
  useAuthCallbackRedirect();
  return null;
}
