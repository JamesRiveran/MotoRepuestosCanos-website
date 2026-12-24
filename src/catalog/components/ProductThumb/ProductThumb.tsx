import { Package } from 'lucide-react';
import { useState } from 'react';
import { cx, useImageReady } from '@/shared/ui';
import { FULL_IMAGE_WIDTH, productImageSources, THUMBNAIL_WIDTH } from '../../model';
import styles from './ProductThumb.module.css';

export type ProductThumbProps = {
  imageUrl: string | null;
  alt: string;
  /** card: tarjeta del catálogo · mini: resultados de la lupa */
  size?: 'card' | 'mini';
  /** Foto principal de la página (ficha): se pide de inmediato y con prioridad (mejora el LCP). */
  priority?: boolean;
  className?: string;
  /** Nombre de View Transition del recuadro (la tarjeta en la que se tocó y la ficha, fase 5). */
  transitionName?: string;
};

/** Ancho de la tarjeta: media pantalla en el teléfono, una columna de tres en pantallas anchas. */
const CARD_SIZES = '(max-width: 640px) 50vw, 340px';

type Attempt = { url: string; useFull: boolean; failed: boolean };

/**
 * Foto del producto o la imagen genérica si aún no tiene (RF-02, RN-02). La tarjeta usa la
 * miniatura de 400 px y deja que el navegador elija la de 1200 si la pantalla la necesita; la lupa
 * y el carrito, solo la miniatura; la ficha (`priority`), la grande, igual que su precarga. Si la
 * miniatura no está, se usa la grande; si tampoco, la imagen genérica.
 */
export function ProductThumb({
  imageUrl,
  alt,
  size = 'card',
  priority = false,
  className,
  transitionName,
}: ProductThumbProps) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const current = attempt?.url === imageUrl ? attempt : null;
  const sources = imageUrl ? productImageSources(imageUrl) : null;
  const useFull = !sources || priority || Boolean(current?.useFull);
  const showImage = imageUrl !== null && !current?.failed;

  const src = useFull || !sources ? imageUrl : sources.thumb;
  const srcSet =
    sources && !useFull && size === 'card'
      ? `${sources.thumb} ${THUMBNAIL_WIDTH}w, ${sources.full} ${FULL_IMAGE_WIDTH}w`
      : undefined;

  // v2.24: en el sitio público, la foto entra con un fundido al cargar (la prioritaria, la de la
  // ficha, no: con opacidad 0 Chrome no la cuenta como LCP)
  const ready = useImageReady(showImage ? src : null);

  const onError = () => {
    if (!imageUrl) return;
    setAttempt(
      useFull
        ? { url: imageUrl, useFull, failed: true }
        : { url: imageUrl, useFull: true, failed: false },
    );
  };

  return (
    <div
      className={cx(styles.thumb, styles[size], className)}
      data-photo={showImage && !priority ? ready.state : undefined}
      style={transitionName ? { viewTransitionName: transitionName } : undefined}
    >
      {showImage && src ? (
        <img
          key={src}
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? CARD_SIZES : undefined}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          width={400}
          height={400}
          className={styles.image}
          ref={ready.imageProps.ref}
          onLoad={ready.imageProps.onLoad}
          onError={onError}
        />
      ) : (
        <div className={styles.placeholder} role="img" aria-label={`${alt}: foto próximamente`}>
          <Package size={size === 'mini' ? 20 : 40} strokeWidth={1.5} aria-hidden="true" />
          {size === 'card' && <span className={styles.caption}>Foto próximamente</span>}
        </div>
      )}
    </div>
  );
}
