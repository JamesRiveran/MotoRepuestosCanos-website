import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BackCrumbsSlotContext } from './back-crumbs-context';

/**
 * Pone las migas de la página dentro de la franja «Volver» (AV1, v2.25). Sin franja se dibujan en
 * su lugar. El hueco existe desde el primer cuadro (la franja lo publica en su ref, antes de
 * pintar), así que las migas no saltan de lugar.
 */
export function BackBarCrumbs({ children }: { children: ReactNode }) {
  const slot = useContext(BackCrumbsSlotContext);
  return slot ? createPortal(children, slot) : children;
}
