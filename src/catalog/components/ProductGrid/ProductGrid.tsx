import type { ReactNode } from 'react';
import { cx, skeletonZone, type SkeletonState } from '@/shared/ui';
import type { CatalogProduct } from '../../model';
import { ProductCard } from '../ProductCard/ProductCard';
import { ProductCardSkeleton } from '../ProductCard/ProductCardSkeleton';
import styles from './ProductGrid.module.css';

export type ProductGridProps = {
  products: CatalogProduct[];
  /** Atenúa la rejilla mientras llega la página siguiente. */
  updating?: boolean;
  renderActions?: (product: CatalogProduct) => ReactNode;
};

export function ProductGrid({ products, updating = false, renderActions }: ProductGridProps) {
  return (
    <ul className={cx(styles.grid, updating && styles.updating)} aria-busy={updating || undefined}>
      {products.map((product) => (
        <li key={product.id} className={styles.item}>
          <ProductCard product={product} actions={renderActions?.(product)} />
        </li>
      ))}
    </ul>
  );
}

export type ProductGridSkeletonProps = {
  count?: number;
  /** Estado de `useSkeletonVisibility`: en los primeros 200 ms la rejilla reserva el lugar sin verse. */
  state: SkeletonState;
  withActions?: boolean;
};

/** Tarjetas skeleton mientras cargan los productos por primera vez (v2.24). */
export function ProductGridSkeleton({ count = 6, state, withActions }: ProductGridSkeletonProps) {
  return (
    <div {...skeletonZone(state, 'Cargando productos')}>
      <ul className={styles.grid} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className={styles.item}>
            <ProductCardSkeleton withActions={withActions} />
          </li>
        ))}
      </ul>
    </div>
  );
}
