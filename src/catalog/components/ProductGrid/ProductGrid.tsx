import type { ReactNode } from 'react';
import { cx } from '@/shared/ui';
import type { CatalogProduct } from '../../model';
import { ProductCard } from '../ProductCard/ProductCard';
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

/** Esqueletos mientras cargan los productos por primera vez. */
export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Cargando productos">
      <ul className={styles.grid} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className={styles.item}>
            <div className={styles.skeletonImage} />
            <div className={cx(styles.skeletonLine, styles.wide)} />
            <div className={styles.skeletonLine} />
          </li>
        ))}
      </ul>
    </div>
  );
}
