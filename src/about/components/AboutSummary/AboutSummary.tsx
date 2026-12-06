import type { AboutContent } from '@/shared/config';
import { ButtonLink, cx, SectionHeader } from '@/shared/ui';
import { MAIN_PHOTO_SIZES } from '../../model/main-photo';
import { AboutPhoto } from '../AboutPhoto/AboutPhoto';
import styles from './AboutSummary.module.css';

export type AboutSummaryProps = {
  about: AboutContent;
  /** Enlace a la página completa de Quiénes somos. */
  href: string;
};

/**
 * Resumen de Quiénes somos para el inicio (RF-49). Sin resumen del negocio no se muestra:
 * el sitio no inventa la historia del local.
 */
export function AboutSummary({ about, href }: AboutSummaryProps) {
  if (!about.summary) return null;

  return (
    <section className={styles.section} aria-labelledby="nosotros-titulo">
      <div className={cx('container', styles.grid)}>
        <AboutPhoto photo={about.photos[0] ?? null} sizes={MAIN_PHOTO_SIZES} />
        <div>
          <SectionHeader
            eyebrow="Nosotros"
            title="Quiénes somos"
            titleId="nosotros-titulo"
            inverse
          />
          <p className={styles.text}>{about.summary}</p>
          {about.yearsOfExperience != null && (
            <p className={styles.stat}>
              <strong>{about.yearsOfExperience}</strong>
              <span>años de experiencia</span>
            </p>
          )}
          <ButtonLink to={href} variant="inverse">
            Conoce más sobre nosotros
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
