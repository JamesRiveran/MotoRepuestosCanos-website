import { ChevronLeft, ChevronRight, MessageCircle, Pause, Play } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import type { HeroSlide } from '@/shared/config';
import { ButtonLink, cx, IconButton } from '@/shared/ui';
import { useCarousel } from '../../hooks';
import styles from './HeroCarousel.module.css';

export type HeroCarouselProps = {
  slides: readonly HeroSlide[];
  whatsappHref: string;
};

/**
 * Carrusel de mensajes principales (RF-49). Accesible: botón de pausa, flechas del teclado,
 * anuncio de la diapositiva solo cuando la persona la cambia y sin avance con movimiento reducido.
 */
export function HeroCarousel({ slides, whatsappHref }: HeroCarouselProps) {
  const carousel = useCarousel(slides.length);
  if (slides.length === 0) return null;
  const multiple = slides.length > 1;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') carousel.next();
    if (event.key === 'ArrowLeft') carousel.previous();
  };

  return (
    <section
      className={styles.carousel}
      aria-roledescription="carrusel"
      aria-label="Mensajes principales"
      onKeyDown={multiple ? onKeyDown : undefined}
      onMouseEnter={() => carousel.hold(true)}
      onMouseLeave={() => carousel.hold(false)}
      onFocus={() => carousel.hold(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) carousel.hold(false);
      }}
    >
      <div aria-live={carousel.playing ? 'off' : 'polite'}>
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${slides.length}`}
            hidden={i !== carousel.index}
            className={styles.slide}
          >
            {slide.image ? (
              <img className={styles.image} src={slide.image.src} alt={slide.image.alt} />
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
                  leftIcon={<MessageCircle size={18} aria-hidden="true" />}
                >
                  Escríbenos por WhatsApp
                </ButtonLink>
              </div>
            </div>
          </div>
        ))}
      </div>

      {multiple && (
        <div className={cx('container', styles.controls)}>
          <div className={styles.dots}>
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                className={cx(styles.dot, i === carousel.index && styles.dotActive)}
                aria-label={`Ir al mensaje ${i + 1}`}
                aria-current={i === carousel.index || undefined}
                onClick={() => carousel.go(i)}
              />
            ))}
          </div>
          <div className={styles.arrows}>
            <IconButton
              label={carousel.paused ? 'Reanudar carrusel' : 'Pausar carrusel'}
              icon={carousel.paused ? <Play size={18} /> : <Pause size={18} />}
              variant="inverse"
              onClick={carousel.togglePaused}
            />
            <IconButton
              label="Mensaje anterior"
              icon={<ChevronLeft size={20} />}
              variant="inverse"
              onClick={carousel.previous}
            />
            <IconButton
              label="Mensaje siguiente"
              icon={<ChevronRight size={20} />}
              variant="inverse"
              onClick={carousel.next}
            />
          </div>
        </div>
      )}
    </section>
  );
}
