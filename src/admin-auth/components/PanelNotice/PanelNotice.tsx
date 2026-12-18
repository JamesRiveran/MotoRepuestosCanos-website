import type { ReactNode } from 'react';
import { Button } from '@/shared/ui';
import { EmptyState } from '@/shared/ui';
import styles from './PanelNotice.module.css';

export type PanelNoticeProps = {
  icon: ReactNode;
  title: string;
  description: ReactNode;
  onSignOut: () => void;
  signingOut: boolean;
  /** Otra acción antes de «Salir» (por ejemplo, «Reintentar»). */
  action?: ReactNode;
};

/** Aviso a pantalla completa para quien tiene sesión pero no puede entrar al panel. */
export function PanelNotice({
  icon,
  title,
  description,
  onSignOut,
  signingOut,
  action,
}: PanelNoticeProps) {
  return (
    <main id="contenido" className={styles.page}>
      <EmptyState
        icon={icon}
        title={title}
        description={description}
        action={
          <div className={styles.actions}>
            {action}
            <Button
              variant={action ? 'secondary' : 'primary'}
              onClick={onSignOut}
              loading={signingOut}
            >
              Salir
            </Button>
          </div>
        }
      />
    </main>
  );
}
