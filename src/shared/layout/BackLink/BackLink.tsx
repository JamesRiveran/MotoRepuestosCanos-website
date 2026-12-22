import { ArrowLeft } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ButtonLink, cx } from '@/shared/ui';
import { hasInAppHistory, resolveBack, type BackFallback } from './back-target';
import styles from './BackLink.module.css';

export type BackLinkProps = {
  /** A dónde va si se entró directo a esta página (enlace de WhatsApp, Google). */
  fallback: BackFallback;
  className?: string;
};

/** Ctrl, Cmd, Mayús o rueda: el navegador abre el destino de respaldo en otra pestaña o ventana. */
const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

/**
 * Botón «Volver» (RF-52). Con historial del sitio vuelve a la página anterior (con sus filtros y
 * su posición); si se entró directo, va al destino de respaldo y lo dice («Volver a Motor»).
 * Es un enlace real al respaldo, así que nunca saca al visitante del sitio.
 */
export function BackLink({ fallback, className }: BackLinkProps) {
  // Se vuelve a dibujar en cada navegación: el historial cambia con la ubicación
  useLocation();
  const navigate = useNavigate();
  const action = resolveBack(hasInAppHistory(window.history.state), fallback);
  // Sin historial y sin destino todavía: guarda su lugar, invisible (no se enfoca ni se toca)
  const waiting = fallback.pending === true && action.kind === 'fallback';

  const onClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (action.kind !== 'history' || opensElsewhere(event)) return;
    event.preventDefault();
    void navigate(-1);
  };

  return (
    <ButtonLink
      to={action.to}
      variant="secondary"
      leftIcon={<ArrowLeft size={20} aria-hidden="true" />}
      aria-label={action.ariaLabel}
      onClick={onClick}
      className={cx(styles.link, waiting && styles.waiting, className)}
    >
      {action.text}
    </ButtonLink>
  );
}
