import { Skeleton } from '@/shared/ui';
import styles from './ProductPurchase.module.css';

/**
 * Compra mientras carga la ficha (v2.24): cantidad, «Agregar al carrito» y WhatsApp con sus altos
 * (64, 64 y 60 px) y la nota, que es fija, con su texto real para que ocupe las mismas líneas.
 */
export function ProductPurchaseSkeleton() {
  return (
    <div className={styles.purchase} aria-hidden="true">
      <div className={styles.row}>
        <Skeleton shape="pill" className={styles.skeletonQuantity} />
        <Skeleton shape="pill" className={styles.skeletonAdd} />
      </div>
      <Skeleton shape="pill" className={styles.skeletonQuote} />
      <p className={styles.note}>
        La disponibilidad la confirma un vendedor por WhatsApp. La aplicación indicada por el
        proveedor no garantiza compatibilidad con tu moto.
      </p>
    </div>
  );
}
