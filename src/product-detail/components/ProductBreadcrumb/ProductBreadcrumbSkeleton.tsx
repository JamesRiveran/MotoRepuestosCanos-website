import { Skeleton } from '@/shared/ui';
import styles from './ProductBreadcrumb.module.css';

/** Migas mientras carga la ficha (v2.24): una línea de texto de alto, como las migas. */
export function ProductBreadcrumbSkeleton() {
  return (
    <div className={styles.crumbs} aria-hidden="true">
      {/* El span da la línea de texto: en un contenedor flex la pieza sola no la tendría */}
      <span>
        <Skeleton className={styles.skeletonLine} />
      </span>
    </div>
  );
}
