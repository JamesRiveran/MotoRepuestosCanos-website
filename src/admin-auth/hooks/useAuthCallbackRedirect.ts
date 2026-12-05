import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { routes } from '@/shared/config';
// Imports directos (sin el índice de services/): va en el paquete inicial y no debe traer el panel
import { consumeAuthCallbackSession } from '../services/consume-auth-callback';
import { getAuthCallback } from '../services/get-auth-callback';

let handled = false;

/**
 * Los correos de invitación y recuperación pueden volver a cualquier página del sitio
 * (por defecto, a la URL del sitio). Si el sitio se abrió desde uno, lleva a definir la contraseña.
 */
export function useAuthCallbackRedirect() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (handled) return;
    handled = true;
    const callback = getAuthCallback();
    if (!callback || pathname === routes.adminSetPassword) return;
    // Primero el cliente guarda la sesión del enlace; después se cambia de página (aunque falle)
    void consumeAuthCallbackSession()
      .catch(() => undefined)
      .then(() => navigate(routes.adminSetPassword, { replace: true }));
  }, [navigate, pathname]);
}

/** Solo para pruebas: permite volver a evaluar el enlace. */
export function resetAuthCallbackRedirect() {
  handled = false;
}
