import { ProductThumb } from '@/catalog';
import { ProductBreadcrumb } from '../components/ProductBreadcrumb/ProductBreadcrumb';
import { ProductInfo } from '../components/ProductInfo/ProductInfo';
import { ProductPurchase } from '../components/ProductPurchase/ProductPurchase';
import {
  ProductError,
  ProductNotFound,
  ProductSkeleton,
} from '../components/ProductStatus/ProductStatus';
import { useProductPage } from '../hooks';
import styles from './ProductDetailPage.module.css';

/** /productos/:id: ficha del producto con «Agregar al carrito» (RF-02, RF-11). */
export function ProductDetailPage() {
  const page = useProductPage();
  const { product } = page;

  return (
    <div className={`container ${styles.page}`}>
      {page.status === 'loading' && <ProductSkeleton />}
      {page.status === 'not-found' && (
        <>
          <title>Producto no disponible · Motorepuestos Canos</title>
          <ProductNotFound />
        </>
      )}
      {page.status === 'error' && <ProductError onRetry={page.retry} retrying={page.isRetrying} />}
      {page.status === 'ready' && product && (
        <>
          <title>{`${product.name} · Motorepuestos Canos`}</title>
          <ProductBreadcrumb path={page.primaryPath} />
          <div className={styles.layout}>
            <ProductThumb
              imageUrl={product.imageUrl}
              alt={product.name}
              priority
              className={styles.image}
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
  );
}
