import { ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { catalogHref, type CategoryNode } from '@/catalog';
import { routes } from '@/shared/config';
import styles from './ProductBreadcrumb.module.css';

/** Productos › Sección › Categoría. Cada paso abre el catálogo filtrado. */
export function ProductBreadcrumb({ path }: { path: readonly CategoryNode[] }) {
  const crumbs = [
    { label: 'Productos', to: routes.catalog },
    ...path.map((node) => ({ label: node.name, to: catalogHref({ cat: node.slug }) })),
  ];

  return (
    <nav aria-label="Migas de pan">
      <ol className={styles.crumbs}>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <Fragment key={crumb.to}>
              <li>
                <Link to={crumb.to} className={last ? styles.current : styles.link}>
                  {crumb.label}
                </Link>
              </li>
              {!last && (
                <li aria-hidden="true" className={styles.separator}>
                  <ChevronRight size={16} />
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
