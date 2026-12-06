import type { ResponsivePhoto } from '@/shared/config';
import { cx } from '@/shared/ui';
import { AboutPhoto } from '../AboutPhoto/AboutPhoto';
import styles from './AboutGallery.module.css';

/** En pantalla: una columna en móvil, dos en tableta y tres en escritorio (contenedor de 1280 px). */
const SIZES = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw';

/** Más fotos del local, debajo del texto de Quiénes somos. Todas con carga diferida. */
export function AboutGallery({ photos }: { photos: readonly ResponsivePhoto[] }) {
  if (photos.length === 0) return null;
  return (
    <section className={cx('container', styles.section)} aria-label="Fotos del local">
      <ul className={styles.grid}>
        {photos.map((photo) => (
          <li key={photo.src}>
            <AboutPhoto photo={photo} sizes={SIZES} />
          </li>
        ))}
      </ul>
    </section>
  );
}
