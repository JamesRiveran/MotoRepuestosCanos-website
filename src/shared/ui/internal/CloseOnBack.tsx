import { useContext, useEffect, useId, useRef } from 'react';
import { UNSAFE_DataRouterContext, useLocation, useNavigationType } from 'react-router';
import {
  dialogMark,
  openHistoryDialogs,
  urlOf,
  withDialogMark,
  withoutDialogMark,
} from './dialog-history';

/**
 * Se monta mientras el diálogo está abierto. Al montarse agrega su entrada al historial; si el
 * «atrás» la quita, cierra el diálogo (y, si la URL cambió con el diálogo abierto, como los
 * filtros del móvil, la conserva). Si el diálogo se cierra de otra forma (X, Escape, un botón),
 * quita su entrada, salvo que ya no sea la actual (se siguió un enlace del diálogo).
 */
export function CloseOnBack({ onClose }: { onClose: () => void }) {
  const id = useId();
  const router = useContext(UNSAFE_DataRouterContext)?.router;
  const location = useLocation();
  const navigationType = useNavigationType();
  const url = urlOf(location);
  const marked = dialogMark(location.state) === id;

  const onCloseRef = useRef(onClose);
  const pushed = useRef(false);
  const mounted = useRef(false);
  const seenMarked = useRef(false);
  const baseUrl = useRef(url);
  const lastMarkedUrl = useRef(url);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    mounted.current = true;
    openHistoryDialogs.add(id);
    if (!pushed.current && router) {
      pushed.current = true;
      const current = router.state.location;
      baseUrl.current = urlOf(current);
      void router.navigate(baseUrl.current, {
        state: withDialogMark(current.state, id),
        preventScrollReset: true,
      });
    }
    return () => {
      mounted.current = false;
      openHistoryDialogs.delete(id);
      // Se espera un momento: un enlace del diálogo navega justo después de cerrarlo, y en
      // desarrollo React desmonta y vuelve a montar una vez (StrictMode)
      setTimeout(() => {
        if (mounted.current || !router) return;
        const current = router.state.location;
        if (dialogMark(current.state) !== id) return;
        const currentUrl = urlOf(current);
        if (currentUrl === baseUrl.current) {
          void router.navigate(-1);
        } else {
          void router.navigate(currentUrl, {
            replace: true,
            state: withoutDialogMark(current.state),
            preventScrollReset: true,
          });
        }
      }, 0);
    };
    // Solo al abrir y al cerrar: el resto lo sigue el efecto de abajo
  }, [id, router]);

  // La última URL del diálogo se toma del router en cuanto cambia, sin esperar a que React la
  // dibuje: en WebKit un «atrás» justo después de elegir llegaba antes y se perdía lo elegido
  useEffect(() => {
    if (!router) return;
    return router.subscribe((state) => {
      if (dialogMark(state.location.state) === id) lastMarkedUrl.current = urlOf(state.location);
    });
  }, [id, router]);

  useEffect(() => {
    if (marked) {
      seenMarked.current = true;
      lastMarkedUrl.current = url;
      return;
    }
    if (!seenMarked.current || navigationType !== 'POP') return;
    // «Atrás»: la entrada del diálogo salió del historial
    seenMarked.current = false;
    onCloseRef.current();
    if (router && url !== lastMarkedUrl.current) {
      void router.navigate(lastMarkedUrl.current, { replace: true, preventScrollReset: true });
    }
  }, [marked, url, navigationType, router]);

  return null;
}
