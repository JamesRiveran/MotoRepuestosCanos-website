import { X } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CloseOnBack } from '../internal/CloseOnBack';
import { cx } from '../internal/cx';
import { useDialog } from '../internal/useDialog';
import styles from './Drawer.module.css';

export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** left: menú móvil · right: carrito · bottom: filtros en móvil · top: búsqueda */
  side?: 'left' | 'right' | 'bottom' | 'top';
  variant?: 'light' | 'chrome';
  /** Línea roja bajo el encabezado (panel de filtros del móvil, rediseño v2.22). */
  accent?: boolean;
  /**
   * El «atrás» del teléfono o del navegador lo cierra en vez de cambiar de página (RF-52). Solo
   * dentro de un router con datos; el diseño debe montar `DialogHistoryCleanup`.
   */
  closeOnBack?: boolean;
};

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
  side = 'right',
  variant = 'light',
  accent = false,
  closeOnBack = false,
}: DrawerProps) {
  const titleId = useId();
  const panelRef = useDialog<HTMLDivElement>(open, onClose);

  if (!open) return null;

  return createPortal(
    <div className={styles.overlay} onMouseDown={onClose} data-testid="drawer-overlay">
      {closeOnBack && <CloseOnBack onClose={onClose} />}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(styles.panel, styles[side], styles[variant], accent && styles.accent)}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} aria-label="Cerrar" onClick={onClose}>
            <X size={22} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
