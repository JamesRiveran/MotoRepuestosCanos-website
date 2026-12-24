import { useId } from 'react';
import { Link, useLocation } from 'react-router';
import { routes } from '@/shared/config';
import { cx, dialogAwareNavigation, Skeleton, skeletonZone, type SkeletonState } from '@/shared/ui';
import { catalogSearch, withCategory, type CatalogFilters, type CategoryNode } from '../../model';
import styles from './CategoryNav.module.css';

export type CategoryNavProps = {
  tree: CategoryNode[];
  /** Ruta hasta la categoría elegida: sus niveles quedan desplegados. */
  path: CategoryNode[];
  filters: CatalogFilters;
  /** Mientras llega el árbol (v2.24): filas skeleton en el lugar de las secciones. */
  loading?: SkeletonState;
};

/** Filas skeleton mientras llega el árbol: las secciones de hoy son 8. */
const SECTION_ROWS = 8;

/** Secciones → categorías → subcategorías (RF-03, RF-39, RF-40). Solo se despliega la rama elegida. */
export function CategoryNav({ tree, path, filters, loading = null }: CategoryNavProps) {
  const titleId = useId();
  const openIds = new Set(path.map((node) => node.id));
  // En el panel de filtros del móvil, el «atrás» cierra el panel y conserva la categoría (RF-52)
  const inDialog = dialogAwareNavigation(useLocation().state);

  const linkFor = (slug: string) => ({
    pathname: routes.catalog,
    search: catalogSearch(withCategory(filters, slug)),
  });

  const renderNodes = (nodes: CategoryNode[], depth: number) => (
    <ul className={cx(styles.list, depth > 0 && styles.nested)}>
      {nodes.map((node) => {
        const current = node.slug === filters.cat;
        return (
          <li key={node.id}>
            <Link
              to={linkFor(node.slug)}
              preventScrollReset
              {...inDialog}
              aria-current={current ? 'page' : undefined}
              className={cx(styles.link, current && styles.current)}
            >
              {node.name}
            </Link>
            {openIds.has(node.id) &&
              node.children.length > 0 &&
              renderNodes(node.children, depth + 1)}
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav aria-labelledby={titleId} className={styles.nav} {...skeletonZone(loading)}>
      <h2 id={titleId} className={styles.title}>
        Categoría
      </h2>
      <ul className={styles.list}>
        <li>
          <Link
            to={linkFor('')}
            preventScrollReset
            {...inDialog}
            aria-current={filters.cat ? undefined : 'page'}
            className={cx(styles.link, !filters.cat && styles.current)}
          >
            Todos los productos
          </Link>
        </li>
      </ul>
      {loading ? (
        <ul className={styles.list} aria-hidden="true">
          {Array.from({ length: SECTION_ROWS }, (_, index) => (
            <li key={index}>
              <Skeleton shape="pill" className={styles.skeletonRow} />
            </li>
          ))}
        </ul>
      ) : (
        renderNodes(tree, 0)
      )}
    </nav>
  );
}
