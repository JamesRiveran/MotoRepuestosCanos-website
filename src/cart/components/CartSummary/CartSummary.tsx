import type { ReactNode } from 'react';
import { formatColones } from '@/shared/format';
import { CART_CONDITIONS } from '../../model';
import styles from './CartSummary.module.css';

export type CartSummaryProps = {
  countLabel: string;
  total: number;
  /** Botones del resumen (seguir explorando; la consulta por WhatsApp llega en la fase 4). */
  children?: ReactNode;
};

/** Resumen con total estimado y la leyenda de condiciones (RF-14, RF-16, sección 9). */
export function CartSummary({ countLabel, total, children }: CartSummaryProps) {
  return (
    <section className={styles.summary} aria-labelledby="cart-summary-title">
      <h2 id="cart-summary-title" className="visually-hidden">
        Resumen
      </h2>
      <div className={styles.row}>
        <span>{countLabel}</span>
        <span>IVA incluido</span>
      </div>
      <div className={styles.totalRow}>
        <span className={styles.totalLabel}>Total estimado</span>
        <span className={styles.total}>{formatColones(total)}</span>
      </div>
      {children && <div className={styles.actions}>{children}</div>}
      <p className={styles.conditions}>{CART_CONDITIONS}</p>
    </section>
  );
}
