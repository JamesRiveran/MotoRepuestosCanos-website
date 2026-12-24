import { PRODUCT_PHOTO_TRANSITION } from '@/shared/config';
import { BackBarCrumbs } from '@/shared/layout';
import { cx, Skeleton, skeletonZone, type SkeletonState } from '@/shared/ui';
import { ProductBreadcrumbSkeleton } from '../components/ProductBreadcrumb/ProductBreadcrumbSkeleton';
import { ProductInfoSkeleton } from '../components/ProductInfo/ProductInfoSkeleton';
import { ProductPurchaseSkeleton } from '../components/ProductPurchase/ProductPurchaseSkeleton';
import styles from './ProductDetailPage.module.css';

/**
 * Ficha mientras carga (v2.24): migas, recuadro de la foto y datos con la misma rejilla de la ficha,
 * así nada salta al llegar el producto. El recuadro lleva el nombre de la transición de la tarjeta
 * (fase 5): la foto de la tarjeta crece hasta aquí aunque el producto todavía no haya llegado.
 */
export function ProductDetailSkeleton({ state }: { state: SkeletonState }) {
  return (
    <div className={styles.skeleton} {...skeletonZone(state, 'Cargando producto')}>
      {/* Las migas van en la franja «Volver» (AV1): fuera de esta zona, con su propio estado */}
      <BackBarCrumbs>
        <div {...skeletonZone(state)}>
          <ProductBreadcrumbSkeleton />
        </div>
      </BackBarCrumbs>
      <div className={styles.layout} aria-hidden="true">
        <Skeleton
          shape="box"
          photo
          className={cx(styles.image, styles.imageSkeleton)}
          style={{ viewTransitionName: PRODUCT_PHOTO_TRANSITION }}
        />
        <div className={styles.details}>
          <ProductInfoSkeleton />
          <ProductPurchaseSkeleton />
        </div>
      </div>
    </div>
  );
}
