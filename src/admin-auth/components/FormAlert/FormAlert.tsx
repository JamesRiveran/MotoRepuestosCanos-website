import type { ReactNode } from 'react';
import { cx } from '@/shared/ui';
import styles from './FormAlert.module.css';

/** Aviso dentro de un formulario: error (se anuncia de inmediato) o confirmación. */
export function FormAlert({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cx(styles.alert, styles[tone])}>
      {children}
    </div>
  );
}
