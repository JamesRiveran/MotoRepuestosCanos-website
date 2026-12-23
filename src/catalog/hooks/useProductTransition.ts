import { type MouseEvent, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { isWebKitEngine } from '../model/view-transition-engine';
import { isWebKitTransitionForced } from './webkit-transition-override';

/**
 * Transición de la tarjeta a la ficha (rediseño fase 5, v2.23). Al tocar la tarjeta, le pone el
 * nombre de la foto (`opening`), arranca la View Transition y navega dentro de ella; el navegador
 * hace crecer el recuadro hasta el de la ficha.
 *
 * No usa `viewTransition` de React Router a propósito: ese recuerda cada par de páginas y anima
 * también el «atrás» entre ellas, y la decisión del usuario es que «Volver» y el «atrás» no se
 * animen. Sin View Transitions en el navegador, con motor WebKit (ver `isWebKitEngine`; salvo con el interruptor
 * `?transicion-webkit=1`, ver `webkit-transition-override`), con
 * movimiento reducido, o con Ctrl, Cmd, Shift, Alt o un botón que no sea el principal (pestaña
 * nueva), el enlace funciona como siempre.
 */
export function useProductTransition(href: string) {
  const navigate = useNavigate();
  const [opening, setOpening] = useState(false);

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (typeof document.startViewTransition !== 'function') return;
    if (isWebKitEngine(navigator.userAgent) && !isWebKitTransitionForced()) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    // El nombre tiene que estar puesto antes de que el navegador tome la foto de la página actual
    flushSync(() => setOpening(true));
    const transition = document.startViewTransition(() => navigate(href, { flushSync: true }));
    // Si la tarjeta sigue montada (la navegación falló), se le quita el nombre
    void transition.finished.finally(() => setOpening(false));
  };

  return { opening, onClick };
}
