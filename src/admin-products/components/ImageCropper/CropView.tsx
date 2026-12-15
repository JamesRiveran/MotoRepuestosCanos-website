import type { displayBox } from '../../model';
import styles from './ImageCropper.module.css';

export type CropBox = ReturnType<typeof displayBox>;

/** La foto posicionada dentro de un cuadrado según el encuadre (marco, tarjeta o miniatura). */
export function CropView({ src, box }: { src: string; box: CropBox }) {
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      className={styles.photo}
      style={{
        left: `${box.left}%`,
        top: `${box.top}%`,
        width: `${box.width}%`,
        height: `${box.height}%`,
      }}
    />
  );
}
