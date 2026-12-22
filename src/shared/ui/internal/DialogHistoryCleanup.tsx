import { useContext, useEffect } from 'react';
import { UNSAFE_DataRouterContext, useLocation, useNavigationType } from 'react-router';
import { dialogMark, openHistoryDialogs } from './dialog-history';

/**
 * Salta las entradas de diálogos que ya no están abiertos (quedan si se siguió un enlace desde el
 * diálogo y luego se vuelve): sin esto, un «atrás» no cambiaría nada en pantalla. Va una vez en el
 * diseño que usa diálogos con `closeOnBack`.
 */
export function DialogHistoryCleanup() {
  const router = useContext(UNSAFE_DataRouterContext)?.router;
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== 'POP' || !router) return;
    if (dialogMark(location.state) === undefined || openHistoryDialogs.size > 0) return;
    void router.navigate(-1);
  }, [location, navigationType, router]);

  return null;
}
