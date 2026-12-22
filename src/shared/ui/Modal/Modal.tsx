import { X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseOnBack } from '../internal/CloseOnBack';
import { cx } from '../internal/cx';
import { useDialog } from '../internal/useDialog';
import styles from './Modal.module.css';

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Impide cerrar con Escape o clic fuera (p. ej. mientras se verifica el carrito). */
  dismissible?: boolean;
  /** Cambia cuando el contenido pasa a otro paso: el foco se mueve al nuevo contenido. */
  focusKey?: string;
  /** En pantallas angostas ocupa toda la pantalla (p. ej. el encuadre de una foto). */
  fullScreenOnMobile?: boolean;
  /**
   * El «atrás» del teléfono o del navegador lo cierra en vez de cambiar de página (RF-52). Solo
   * dentro de un router con datos; el diseño debe montar `DialogHistoryCleanup`.
   */
  closeOnBack?: boolean;
};

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  dismissible = true,
  focusKey,
  fullScreenOnMobile = false,
  closeOnBack = false,
}: ModalProps) {
  const titleId = useId();
  const close = dismissible ? onClose : () => undefined;
  const panelRef = useDialog<HTMLDivElement>(open, close, focusKey);

  if (!open) return null;

  return createPortal(
    <div
      className={cx(styles.overlay, fullScreenOnMobile && styles.fullScreenOnMobile)}
      onMouseDown={close}
      data-testid="modal-overlay"
    >
      {closeOnBack && <CloseOnBack onClose={close} />}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(styles.panel, styles[size])}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {dismissible && (
            <button type="button" className={styles.close} aria-label="Cerrar" onClick={onClose}>
              <X size={20} aria-hidden="true" />
            </button>
          )}
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
