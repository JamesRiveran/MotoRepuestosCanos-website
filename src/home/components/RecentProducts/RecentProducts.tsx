import type { ReactNode } from 'react';
import { ProductCard, ProductCardSkeleton, type CatalogProduct } from '@/catalog';
import { ButtonLink, SectionHeader, skeletonZone, useSkeletonVisibility } from '@/shared/ui';
import styles from './RecentProducts.module.css';

/** Las 4 tarjetas que pide el inicio (`useRecentProducts(4)`). */
const SKELETON_CARDS = 4;

export type RecentProductsProps = {
  products: readonly CatalogProduct[];
  /** Mientras llegan (v2.24): el título y 4 tarjetas skeleton, para que nada salte debajo. */
  isLoading?: boolean;
  catalogHref: string;
  renderProductActions?: (product: CatalogProduct) => ReactNode;
};

/**
 * «Recién agregados»: los productos visibles más nuevos (RF-49). Sin productos, no se muestra; mientras
 * cargan, la sección ya ocupa su lugar con tarjetas skeleton (v2.24).
 */
export function RecentProducts({
  products,
  isLoading = false,
  catalogHref,
  renderProductActions,
}: RecentProductsProps) {
  const skeleton = useSkeletonVisibility(isLoading);
  if (!skeleton && products.length === 0) return null;

  return (
    <section className="container" aria-labelledby="recientes-titulo">
      <SectionHeader
        eyebrow="Novedades"
        title="Recién agregados"
        titleId="recientes-titulo"
        action={
          <ButtonLink to={catalogHref} variant="secondary" size="sm">
            Ver más productos
          </ButtonLink>
        }
      />
      {skeleton ? (
        <div {...skeletonZone(skeleton, 'Cargando productos')}>
          <ul className={styles.grid} aria-hidden="true">
            {Array.from({ length: SKELETON_CARDS }, (_, index) => (
              <li key={index}>
                <ProductCardSkeleton withActions={renderProductActions !== undefined} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className={styles.grid}>
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} actions={renderProductActions?.(product)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
