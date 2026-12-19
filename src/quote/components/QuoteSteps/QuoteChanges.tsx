import { formatColones } from '@/shared/format';
import type { CartChange } from '../../model';
import styles from './QuoteSteps.module.css';

export type QuoteChangesProps = {
  changes: CartChange[];
  /** Total con los datos vigentes. */
  total: number;
  /** Se retiraron todos los productos. */
  isEmpty: boolean;
};

/** Qué cambió desde que el cliente agregó los productos (RF-33). */
export function QuoteChanges({ changes, total, isEmpty }: QuoteChangesProps) {
  return (
    <div>
      <p className={styles.lead}>Desde que agregaste los productos hubo cambios:</p>
      <ul className={styles.changes}>
        {changes.map((change) => (
          <li key={change.productId} className={styles.change}>
            <span className={styles.changeName}>{change.name}</span>
            {change.type === 'price' ? (
              <span className={styles.changeDetail}>
                Antes {formatColones(change.before)} → ahora{' '}
                <strong>{formatColones(change.after)}</strong>
              </span>
            ) : change.type === 'tax' ? (
              <span className={styles.changeDetail}>
                {change.exempt ? 'Ahora es exento de IVA' : 'Ahora incluye IVA'}; el precio sigue en{' '}
                <strong>{formatColones(change.price)}</strong>
              </span>
            ) : (
              <span className={styles.changeDetail}>
                Ya no está en el catálogo; lo quitamos de tu carrito.
              </span>
            )}
          </li>
        ))}
      </ul>
      {isEmpty ? (
        <p>Ninguno de los productos sigue en el catálogo.</p>
      ) : (
        <p>
          Nuevo total estimado: <strong>{formatColones(total)}</strong>
        </p>
      )}
    </div>
  );
}
