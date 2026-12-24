import { cx, Skeleton } from '@/shared/ui';
import styles from './ProductInfo.module.css';

/**
 * Datos de la ficha mientras carga (v2.24), con las clases de `ProductInfo`: antetítulo, nombre en
 * dos líneas (lo más común), SKU y precio, cada línea del alto de su texto.
 */
export function ProductInfoSkeleton() {
  return (
    <div className={styles.info} aria-hidden="true">
      <span className={cx(styles.eyebrow, styles.eyebrowSkeleton)}>
        <span>
          <Skeleton style={{ width: '8em' }} />
        </span>
      </span>
      <div className={styles.name} style={{ width: '100%' }}>
        <Skeleton style={{ width: '95%' }} />
        <Skeleton style={{ width: '60%' }} />
      </div>
      <div className={styles.sku} style={{ width: '100%' }}>
        <Skeleton style={{ width: '6em' }} />
      </div>
      <span className={styles.priceRow}>
        <span className={styles.price}>
          <Skeleton style={{ width: '4.5em' }} />
        </span>
      </span>
    </div>
  );
}
