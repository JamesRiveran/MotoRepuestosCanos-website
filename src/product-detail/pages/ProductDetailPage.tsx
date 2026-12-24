import { ProductThumb } from '@/catalog';
import { BackBarCrumbs, useAfterLoad } from '@/shared/layout';
import { PRODUCT_PHOTO_TRANSITION } from '@/shared/config';
import { ProductBreadcrumb } from '../components/ProductBreadcrumb/ProductBreadcrumb';
import { ProductInfo } from '../components/ProductInfo/ProductInfo';
import { ProductPurchase } from '../components/ProductPurchase/ProductPurchase';
import { ProductError, ProductNotFound } from '../components/ProductStatus/ProductStatus';
import { useSkeletonVisibility } from '@/shared/ui';
import { ProductDetailSkeleton } from './ProductDetailSkeleton';
import { useProductPage } from '../hooks';
import styles from './ProductDetailPage.module.css';

/** Espera para el brillo del fondo: que no compita con el primer pintado ni con la foto (LCP). */
const GLOW_DELAY_MS = 2000;

/** /productos/:id: ficha del producto con «Agregar al carrito» (RF-02, RF-11). */
export function ProductDetailPage() {
  const page = useProductPage();
  const { product } = page;
  const glow = useAfterLoad(GLOW_DELAY_MS);
  // v2.24: el skeleton de la ficha solo si la carga pasa de 200 ms (con la consulta adelantada, casi nunca)
  const skeleton = useSkeletonVisibility(page.status === 'loading');

  return (
    <div className={styles.stage}>
      {glow && <span className={styles.glow} aria-hidden="true" data-testid="product-glow" />}
      <div className={`container ${styles.page}`}>
        {skeleton && <ProductDetailSkeleton state={skeleton} />}
        {page.status === 'not-found' && (
          <>
            <title>Producto no disponible · Motorepuestos Canos</title>
            <ProductNotFound />
          </>
        )}
        {page.status === 'error' && (
          <ProductError onRetry={page.retry} retrying={page.isRetrying} />
        )}
        {!skeleton && page.status === 'ready' && product && (
          <>
            <title>{`${product.name} · Motorepuestos Canos`}</title>
            <BackBarCrumbs>
              <ProductBreadcrumb path={page.primaryPath} />
            </BackBarCrumbs>
            <div className={styles.layout}>
              <ProductThumb
                imageUrl={product.imageUrl}
                alt={product.name}
                priority
                className={styles.image}
                transitionName={PRODUCT_PHOTO_TRANSITION}
              />
              <div className={styles.details}>
                <ProductInfo
                  product={product}
                  description={page.description}
                  category={page.primaryPath.at(-1)}
                  categoryPending={page.categoryPending}
                  otherCategories={page.otherCategories}
                />
                <ProductPurchase
                  productName={product.name}
                  sku={product.sku}
                  quantity={page.quantity}
                  onQuantityChange={page.setQuantity}
                  onAdd={page.addToCart}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
