import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import type { HeroSlide } from '@/shared/config';
import { useAfterLoad } from '@/shared/layout';
import { cx, IconButton } from '@/shared/ui';
import { useCarousel, useSnapTrack } from '../../hooks';
import { HeroSlideView } from './HeroSlideView';
import styles from './HeroCarousel.module.css';

export type HeroCarouselProps = {
  slides: readonly HeroSlide[];
  whatsappHref: string;
};

/**
 * Carrusel de mensajes principales (RF-49). Accesible: botón de pausa, flechas del teclado,
 * anuncio de la diapositiva solo cuando la persona la cambia y sin avance con movimiento reducido.
 * Desde AV2 (v2.25) los slides van en un riel con `scroll-snap`: en el celular se deslizan con el
 * dedo, sin librerías.
 */
export function HeroCarousel({ slides, whatsappHref }: HeroCarouselProps) {
  const carousel = useCarousel(slides.length);
  const track = useSnapTrack(carousel.index, carousel.go);
  const afterLoad = useAfterLoad(1000);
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
      <div
        ref={track.trackRef}
        className={styles.track}
        aria-live={carousel.playing ? 'off' : 'polite'}
      >
        {slides.map((slide, i) => (
          <HeroSlideView
            key={slide.id}
            slide={slide}
            position={i + 1}
            total={slides.length}
            current={i === carousel.index}
            priority={i === 0}
            deferred={!afterLoad}
            blend={afterLoad}
            whatsappHref={whatsappHref}
          />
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
