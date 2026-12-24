import { MessageCircle } from 'lucide-react';
import type { HeroSlide } from '@/shared/config';
import { ButtonLink, cx } from '@/shared/ui';
import { HERO_PHOTO_SIZES } from '../../model';
import styles from './HeroCarousel.module.css';

export type HeroSlideViewProps = {
  slide: HeroSlide;
  position: number;
  total: number;
  current: boolean;
  /** La foto del primer slide es el LCP del inicio: se pide de inmediato y con prioridad alta. */
  priority: boolean;
  /**
   * Las otras se piden después de la carga: mientras tanto el recuadro queda oscuro, sin <img>
   * (en un riel horizontal, loading=lazy igual las pediría junto con la del LCP).
   */
  deferred: boolean;
  /**
   * Fundido de la foto con el fondo: se monta después de la carga. Pintado en el primer cuadro, el
   * degradado bajaba Lighthouse móvil del inicio de ~93 a ~80 (el Chrome sin GPU tarda en el
   * raster; con la foto sola, 97). Mientras tanto la foto ya se ve entera, solo con el borde recto.
   */
  blend: boolean;
  whatsappHref: string;
};

/** Un slide del carrusel: foto (si hay), mensaje y acciones. */
export function HeroSlideView({
  slide,
  position,
  total,
  current,
  priority,
  deferred,
  blend,
  whatsappHref,
}: HeroSlideViewProps) {
  return (
    <div
      role="group"
      aria-roledescription="diapositiva"
      aria-label={`${position} de ${total}`}
      // Los slides que no se ven siguen en el riel (para deslizarlos con el dedo), pero no se
      // enfocan ni se leen
      inert={!current}
      className={styles.slide}
    >
      {slide.image ? (
        <div className={styles.media}>
          {(priority || !deferred) && (
            <img
              className={styles.image}
              src={slide.image.src}
              srcSet={slide.image.srcSet}
              sizes={HERO_PHOTO_SIZES}
              width={slide.image.width}
              height={slide.image.height}
              alt={slide.image.alt}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
            />
          )}
          {blend && <span className={styles.blend} aria-hidden="true" />}
        </div>
      ) : (
        <span className={styles.decoration} aria-hidden="true" />
      )}
      <div className={cx('container', styles.content)}>
        {slide.eyebrow && <p className={styles.eyebrow}>{slide.eyebrow}</p>}
        <h2 className={styles.title}>{slide.title}</h2>
        {slide.text && <p className={styles.text}>{slide.text}</p>}
        <div className={styles.actions}>
          {slide.action && (
            <ButtonLink to={slide.action.to} size="lg">
              {slide.action.label}
            </ButtonLink>
          )}
          <ButtonLink
            to={whatsappHref}
            variant="inverse"
            size="lg"
            className={styles.whatsapp}
            leftIcon={<MessageCircle size={18} aria-hidden="true" />}
          >
            Escríbenos por WhatsApp
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
