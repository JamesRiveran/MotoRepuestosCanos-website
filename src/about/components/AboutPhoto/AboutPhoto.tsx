import type { ResponsivePhoto } from '@/shared/config';
import { cx, useImageReady } from '@/shared/ui';
import styles from './AboutPhoto.module.css';

export type AboutPhotoProps = {
  photo: ResponsivePhoto | null;
  /** Ancho que ocupa en pantalla, para que el navegador elija el tamaño del srcset. */
  sizes: string;
  /** Primera foto visible de la página: carga inmediata y prioritaria; las demás, diferidas. */
  priority?: boolean;
  className?: string;
};

/**
 * Foto del local con varios tamaños. Sin fotos, el logotipo para fondo oscuro sobre la banda de la
 * marca (esa banda es oscura en los dos temas).
 */
export function AboutPhoto({ photo, sizes, priority = false, className }: AboutPhotoProps) {
  const ready = useImageReady(photo && !priority ? photo.src : null);
  if (photo && !priority && ready.state !== 'failed') {
    // v2.24: recuadro skeleton mientras carga y fundido corto al terminar (la prioritaria, sin
    // fundido: es el LCP de /nosotros)
    return (
      <span className={cx(styles.frame, className)} data-photo={ready.state}>
        <img
          className={styles.framed}
          src={photo.src}
          srcSet={photo.srcSet}
          sizes={sizes}
          width={photo.width}
          height={photo.height}
          alt={photo.alt}
          loading="lazy"
          decoding="async"
          {...ready.imageProps}
        />
      </span>
    );
  }
  if (photo && priority) {
    return (
      <img
        className={cx(styles.photo, className)}
        src={photo.src}
        srcSet={photo.srcSet}
        sizes={sizes}
        width={photo.width}
        height={photo.height}
        alt={photo.alt}
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />
    );
  }
  return (
    <div className={cx(styles.fallback, className)}>
      <img src="/logo-canos-oscuro.webp" alt="" width={282} height={128} className={styles.logo} />
    </div>
  );
}
