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
 * Encuadre al estilo de la foto de perfil: se ve la foto completa y encima un cuadro fijo en el
 * centro (la tarjeta del catálogo, 1:1); lo que queda fuera del cuadro se oscurece. La foto se
 * arrastra y se pellizca en toda el área; el cuadro no se mueve.
 */
export function CropFrame({ src, box, bindings, describedBy }: CropFrameProps) {
  return (
    <div
      ref={bindings.ref}
      role="application"
      aria-roledescription="área de encuadre"
      aria-label="Encuadre de la foto"
      aria-describedby={describedBy}
      tabIndex={0}
      data-autofocus
      data-testid="crop-area"
      className={styles.area}
      onPointerDown={bindings.onPointerDown}
      onPointerMove={bindings.onPointerMove}
      onPointerUp={bindings.onPointerUp}
      onPointerCancel={bindings.onPointerCancel}
      onKeyDown={bindings.onKeyDown}
    >
      {/* La foto se posiciona respecto del cuadro y se desborda hacia el área (visible, oscurecida) */}
      <div ref={bindings.frameRef} className={styles.window} data-testid="crop-frame">
        <div className={styles.windowFill} />
        <CropView src={src} box={box} />
        <div className={styles.mask} aria-hidden="true" />
      </div>
    </div>
  );
}
