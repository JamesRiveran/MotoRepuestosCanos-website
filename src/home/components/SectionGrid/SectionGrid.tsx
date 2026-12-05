import { Link } from 'react-router';
import { ButtonLink, cx, SectionHeader } from '@/shared/ui';
import type { HomeSection } from '../../hooks';
import styles from './SectionGrid.module.css';

export type SectionGridProps = {
  sections: readonly HomeSection[];
  isLoading: boolean;
  catalogHref: string;
};

const SKELETONS = 8;

/** «Explora por sección»: secciones del catálogo, con las destacadas resaltadas (RF-49). */
export function SectionGrid({ sections, isLoading, catalogHref }: SectionGridProps) {
  if (!isLoading && sections.length === 0) return null;

  return (
    <section className="container" aria-labelledby="secciones-titulo">
      <SectionHeader
        eyebrow="Catálogo"
        title="Explora por sección"
        titleId="secciones-titulo"
        action={
          <ButtonLink to={catalogHref} variant="secondary" size="sm">
            Ver todo el catálogo
          </ButtonLink>
        }
      />
      <ul className={styles.grid} aria-busy={isLoading || undefined}>
        {isLoading
          ? Array.from({ length: SKELETONS }, (_, i) => (
              <li key={i} className={cx(styles.card, styles.skeleton)} aria-hidden="true" />
            ))
          : sections.map((section) => (
              <li key={section.id}>
                <Link
                  to={section.href}
                  className={cx(styles.card, section.featured && styles.featured)}
                >
                  <span className={styles.name}>{section.name}</span>
                  {section.childCount > 0 && (
                    <span className={styles.meta}>
                      {section.childCount} {section.childCount === 1 ? 'categoría' : 'categorías'}{' '}
                      <span aria-hidden="true">→</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}
