import type { CropFrameBindings } from '../../hooks';
import { CropView, type CropBox } from './CropView';
import styles from './ImageCropper.module.css';

export type CropFrameProps = {
  src: string;
  box: CropBox;
  bindings: CropFrameBindings;
  /** id del texto con las instrucciones. */
  describedBy: string;
};

/**
 * Marco cuadrado del encuadre, con los mismos colores y esquinas que la tarjeta del catálogo. Se
 * arrastra con mouse o dedo, se pellizca, acepta la rueda y el teclado (lo atiende el hook).
 */
export function CropFrame({ src, box, bindings, describedBy }: CropFrameProps) {
  return (
    <div
      ref={bindings.ref}
      role="application"
      aria-roledescription="área de encuadre"
      aria-label="Foto en el cuadrado de la tarjeta"
      aria-describedby={describedBy}
      tabIndex={0}
      data-autofocus
      data-testid="crop-frame"
      className={styles.frame}
      onPointerDown={bindings.onPointerDown}
      onPointerMove={bindings.onPointerMove}
      onPointerUp={bindings.onPointerUp}
      onPointerCancel={bindings.onPointerCancel}
      onKeyDown={bindings.onKeyDown}
    >
      <CropView src={src} box={box} />
    </div>
  );
}
