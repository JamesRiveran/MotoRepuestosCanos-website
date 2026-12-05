import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { getAuthCallback } from '../services';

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
    navigate(routes.adminSetPassword, { replace: true });
  }, [navigate, pathname]);
}

/** Solo para pruebas: permite volver a evaluar el enlace. */
export function resetAuthCallbackRedirect() {
  handled = false;
}
