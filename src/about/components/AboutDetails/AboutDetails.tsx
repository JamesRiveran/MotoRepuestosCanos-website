import { MessageCircle } from 'lucide-react';
import type { AboutContent } from '@/shared/config';
import { ButtonLink, cx } from '@/shared/ui';
import { AboutGallery } from '../AboutGallery/AboutGallery';
import { AboutPhoto } from '../AboutPhoto/AboutPhoto';
import styles from './AboutDetails.module.css';

export type AboutDetailsProps = {
  about: AboutContent;
  /** «Taller y motorepuestos»: lo único que se dice del negocio mientras no llegue su texto. */
  tagline: string;
  catalogHref: string;
  whatsappHref: string;
};

/** Junto al texto: media pantalla en escritorio, ancho completo en móvil. */
const MAIN_PHOTO_SIZES = '(min-width: 1024px) 600px, 100vw';

/** Cuerpo de /nosotros (RF-44). Cada dato pendiente (`null`) se omite; nunca se rellena. */
export function AboutDetails({ about, tagline, catalogHref, whatsappHref }: AboutDetailsProps) {
  const paragraphs = about.paragraphs ?? [];
  const [mainPhoto = null, ...morePhotos] = about.photos;

  return (
    <>
      <div className={cx('container', styles.grid)}>
        <div className={styles.text}>
          <p className={styles.tagline}>{tagline}</p>
          {paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {about.yearsOfExperience != null && (
            <p className={styles.stat}>
              <strong>{about.yearsOfExperience}</strong>
              <span>años de experiencia</span>
            </p>
          )}
          <div className={styles.actions}>
            <ButtonLink to={catalogHref}>Ver productos</ButtonLink>
            <ButtonLink
              to={whatsappHref}
              variant="secondary"
              leftIcon={<MessageCircle size={18} aria-hidden="true" />}
            >
              Escríbenos por WhatsApp
            </ButtonLink>
          </div>
        </div>
        <AboutPhoto photo={mainPhoto} sizes={MAIN_PHOTO_SIZES} priority />
      </div>
      <AboutGallery photos={morePhotos} />
    </>
  );
}
