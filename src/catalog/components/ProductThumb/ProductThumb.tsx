import { Package } from 'lucide-react';
import { useState } from 'react';
import { cx } from '@/shared/ui';
import styles from './ProductThumb.module.css';

export type ProductThumbProps = {
  imageUrl: string | null;
  alt: string;
  /** card: tarjeta del catálogo · mini: resultados de la lupa */
  size?: 'card' | 'mini';
  /** Foto principal de la página (ficha): se pide de inmediato y con prioridad (mejora el LCP). */
  priority?: boolean;
  className?: string;
};

/** Foto del producto o la imagen genérica si aún no tiene (RF-02, RN-02). */
export function ProductThumb({
  imageUrl,
  alt,
  size = 'card',
  priority = false,
  className,
}: ProductThumbProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = imageUrl !== null && imageUrl !== failedUrl;

  return (
    <div className={cx(styles.thumb, styles[size], className)}>
      {showImage ? (
        <img
          src={imageUrl}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          width={400}
          height={400}
          className={styles.image}
          onError={() => setFailedUrl(imageUrl)}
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
