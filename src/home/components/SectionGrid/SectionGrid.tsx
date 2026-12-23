import { Link } from 'react-router';
import { useAfterLoad } from '@/shared/layout';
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
const PHOTO_SIZES = '(min-width: 1024px) 340px, 50vw';

/**
 * Las fotos se piden después de la carga: con `loading="lazy"` solo, Chrome las pedía a los ~0,4 s
 * (la grilla queda dentro de su margen de carga anticipada) y competían con el primer pintado.
 */
const PHOTO_DELAY_MS = 2000;

/**
 * «Explora por sección»: secciones del catálogo, con las destacadas resaltadas (RF-49). Rediseño
 * v2.22: mosaico 7:3 como la referencia, con la foto del negocio (D2) y un velo oscuro abajo para
 * que el texto se lea; la sección sin foto lleva la superficie con el trazo rojo (D1).
 */
export function SectionGrid({ sections, isLoading, catalogHref }: SectionGridProps) {
  const photosReady = useAfterLoad(PHOTO_DELAY_MS);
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
              <li key={i} aria-hidden="true">
                <span className={cx(styles.card, styles.skeleton)} />
              </li>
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
                  {section.photo && photosReady && (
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
                  {!section.photo && <span className={styles.stroke} aria-hidden="true" />}
                  <span className={styles.name}>{section.name}</span>
                  {section.childCount > 0 && (
                    <span className={styles.meta}>
                      {section.childCount} {section.childCount === 1 ? 'categoría' : 'categorías'}{' '}
                      <span className={styles.arrow} aria-hidden="true">
                        →
                      </span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
      </ul>
    </section>
  );
}
