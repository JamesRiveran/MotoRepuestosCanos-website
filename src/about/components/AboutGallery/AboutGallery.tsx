import type { ResponsivePhoto } from '@/shared/config';
import { cx } from '@/shared/ui';
import { AboutPhoto } from '../AboutPhoto/AboutPhoto';
import styles from './AboutGallery.module.css';

/** En pantalla: una columna en móvil, dos en tableta y tres en escritorio (contenedor de 1440 px). */
const SIZES = '(min-width: 1024px) 460px, (min-width: 640px) 50vw, 100vw';
/** AV4 (v2.25): con tres fotos, la primera grande (dos tercios del ancho en el escritorio). */
const FEATURED_SIZES = '(min-width: 1024px) 920px, 100vw';

/** Más fotos del local, debajo del texto de Quiénes somos. Todas con carga diferida. */
export function AboutGallery({ photos }: { photos: readonly ResponsivePhoto[] }) {
  if (photos.length === 0) return null;
  return (
    <section className={cx('container', styles.section)} aria-label="Fotos del local">
      <ul className={cx(styles.grid, photos.length === 3 && styles.asymmetric)}>
        {photos.map((photo, index) => {
          const featured = photos.length === 3 && index === 0;
          return (
            <li key={photo.src} className={featured ? styles.featured : undefined}>
              <AboutPhoto
                photo={photo}
                sizes={featured ? FEATURED_SIZES : SIZES}
                className={featured ? styles.featuredPhoto : undefined}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
