import { cx } from '@/shared/ui';
import { formatStock, stockLevel } from '../../model';
import styles from './StockValue.module.css';

/** Existencias en el panel. Las negativas se señalan (RF-36); el cliente nunca las ve. */
export function StockValue({ stock }: { stock: number }) {
  const level = stockLevel(stock);
  return (
    <span className={cx(styles.stock, styles[level])}>
      {formatStock(stock)}
      {level === 'negative' && <span className={styles.note}> negativo</span>}
    </span>
  );
}
