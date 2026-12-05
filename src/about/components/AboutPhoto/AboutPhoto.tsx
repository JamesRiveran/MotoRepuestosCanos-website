import type { ContentImage } from '@/shared/config';
import styles from './AboutPhoto.module.css';

/** Foto del local; mientras no llegue, el logotipo sobre el fondo oscuro de la marca. */
export function AboutPhoto({ photo }: { photo: ContentImage | null }) {
  if (photo) {
    return <img className={styles.photo} src={photo.src} alt={photo.alt} loading="lazy" />;
  }
  return (
    <div className={styles.fallback}>
      <img src="/logo-canos.webp" alt="" width={512} height={258} className={styles.logo} />
    </div>
  );
}
