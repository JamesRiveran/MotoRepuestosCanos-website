import type { ReactNode } from 'react';
import styles from './QuoteSteps.module.css';

/** Botones al pie de cada paso del diálogo. */
export function QuoteActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}
