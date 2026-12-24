import { Skeleton } from '@/shared/ui';
import styles from './ProductCard.module.css';

// El cuerpo de la tarjeta alinea al inicio: sin ancho propio, las líneas en % quedarían en cero
const FULL = { width: '100%' };

export type ProductCardSkeletonProps = {
  /** Los dos botones redondos de 44 px (consulta y «+»), como la tarjeta del catálogo. */
  withActions?: boolean;
};

/**
 * Tarjeta mientras carga (v2.24): las mismas clases que `ProductCard`, así el recuadro de la foto,
 * el nombre de dos líneas, el SKU y el pie miden lo mismo y nada salta al llegar los datos.
 */
export function ProductCardSkeleton({ withActions = true }: ProductCardSkeletonProps) {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={styles.media}>
        <Skeleton shape="box" photo className={styles.skeletonPhoto} />
      </div>
      <div className={styles.body}>
        <span className={styles.name} style={FULL}>
          <Skeleton style={{ width: '92%' }} />
          <Skeleton style={{ width: '64%' }} />
        </span>
        <span className={styles.sku} style={FULL}>
          <Skeleton style={{ width: '38%' }} />
        </span>
        <div className={styles.footer}>
          <span className={styles.price} style={{ width: '45%' }}>
            <Skeleton style={{ width: '100%' }} />
          </span>
          {withActions && (
            <div className={styles.actions}>
              <Skeleton shape="pill" className={styles.skeletonButton} />
              <Skeleton shape="pill" className={styles.skeletonButton} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
