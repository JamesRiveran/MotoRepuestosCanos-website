import { cx } from '@/shared/ui';
import { CropView, type CropBox } from './CropView';
import styles from './ImageCropper.module.css';

/** Vista previa en vivo a los tamaños reales: tarjeta del catálogo y resultados de la lupa. */
export function CropPreview({ src, box }: { src: string; box: CropBox }) {
  return (
    <figure className={styles.preview} aria-hidden="true">
      <div className={styles.previewItem}>
        <div className={cx(styles.thumb, styles.thumbCard)}>
          <CropView src={src} box={box} />
        </div>
        <span className={styles.previewCaption}>Tarjeta del catálogo</span>
      </div>
      <div className={styles.previewItem}>
        <div className={cx(styles.thumb, styles.thumbMini)}>
          <CropView src={src} box={box} />
        </div>
        <span className={styles.previewCaption}>Búsqueda</span>
      </div>
    </figure>
  );
}
