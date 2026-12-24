import { Fragment } from 'react';
import { Link } from 'react-router';
import { routes } from '@/shared/config';
import { BackBarCrumbs } from '@/shared/layout';
import { Skeleton, skeletonZone, type SkeletonState } from '@/shared/ui';
import { catalogSearch, EMPTY_FILTERS, type CategoryNode } from '../../model';
import styles from './CatalogHero.module.css';

export type CatalogHeroProps = {
  title: string;
  /** Ruta de la categoría elegida para las migas de pan. */
  path: CategoryNode[];
  /** «24 productos»; null mientras se calcula. */
  countLabel: string | null;
  /** Mientras llega el total (v2.24): una línea skeleton en el lugar del conteo. */
  countLoading?: SkeletonState;
};

/** Migas de pan (en la franja «Volver», AV1), título y cantidad de resultados. */
export function CatalogHero({ title, path, countLabel, countLoading = null }: CatalogHeroProps) {
  const crumbs = [
    { label: 'Inicio', to: routes.home },
    { label: 'Productos', to: routes.catalog },
    ...path.map((node) => ({
      label: node.name,
      to: `${routes.catalog}${catalogSearch({ ...EMPTY_FILTERS, cat: node.slug })}`,
    })),
  ];

  return (
    <section className={styles.hero}>
      <div className="container">
        <BackBarCrumbs>
          <nav aria-label="Migas de pan">
            <ol className={styles.crumbs}>
              {crumbs.map((crumb, index) => {
                const last = index === crumbs.length - 1;
                return (
                  <Fragment key={crumb.to}>
                    <li>
                      {last ? (
                        <span aria-current="page">{crumb.label}</span>
                      ) : (
                        <Link to={crumb.to} className={styles.crumbLink}>
                          {crumb.label}
                        </Link>
                      )}
                    </li>
                    {!last && (
                      <li aria-hidden="true" className={styles.separator}>
                        /
                      </li>
                    )}
                  </Fragment>
                );
              })}
            </ol>
          </nav>
        </BackBarCrumbs>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.count} aria-live="polite" {...skeletonZone(countLoading)}>
          {countLoading ? <Skeleton className={styles.countLine} /> : (countLabel ?? ' ')}
        </p>
      </div>
    </section>
  );
}
