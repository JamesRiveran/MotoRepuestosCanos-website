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

/** Ancho de cada tarjeta en pantalla: 2 columnas en el celular, 4 desde 1024 px. */
const PHOTO_SIZES = '(min-width: 1024px) 300px, 50vw';

/**
 * «Explora por sección»: secciones del catálogo, con las destacadas resaltadas (RF-49). Rediseño
 * v2.22 (D1): superficie con el trazo rojo, nombre y «N categorías»; la foto del negocio (D2) solo
 * si existe, con un velo oscuro para que el texto se lea.
 */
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
                  className={cx(
                    styles.card,
                    section.featured && styles.featured,
                    section.photo && styles.withPhoto,
                  )}
                >
                  {section.photo && (
                    // Decorativa: el nombre de la sección ya da el nombre del enlace
                    <img
                      className={styles.photo}
                      src={section.photo.src}
                      srcSet={section.photo.srcSet}
                      sizes={PHOTO_SIZES}
                      width={section.photo.width}
                      height={section.photo.height}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <span className={styles.stroke} aria-hidden="true" />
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
