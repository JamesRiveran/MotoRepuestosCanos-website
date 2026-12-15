import { useId } from 'react';
import { Button, Modal } from '@/shared/ui';
import type { ImageCropperController } from '../../hooks';
import { CropControls } from './CropControls';
import { CropFrame } from './CropFrame';
import { CropPreview } from './CropPreview';
import styles from './ImageCropper.module.css';

export type ImageCropperProps = {
  /** Foto por encuadrar (URL temporal); null cierra el diálogo. */
  src: string | null;
  cropper: ImageCropperController;
  /** Generando la imagen final. */
  processing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Paso de encuadre al elegir una foto: lo que queda dentro del cuadrado es exactamente lo que se ve
 * en la tarjeta del catálogo y en la ficha. En pantallas angostas ocupa toda la pantalla.
 */
export function ImageCropper({ src, cropper, processing, onConfirm, onCancel }: ImageCropperProps) {
  const helpId = useId();
  const { crop, box } = cropper;
  const ready = src !== null && crop !== null && box !== null;

  return (
    <Modal
      open={src !== null}
      onClose={onCancel}
      title="Encuadra la foto"
      size="lg"
      fullScreenOnMobile
      dismissible={!processing}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={processing}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} loading={processing} disabled={!ready}>
            Usar esta foto
          </Button>
        </>
      }
    >
      {ready && (
        <div className={styles.layout}>
          <div className={styles.stage}>
            <CropFrame src={src} box={box} bindings={cropper.frame} describedBy={helpId} />
            <p id={helpId} className={styles.help}>
              Arrastra la foto para elegir qué parte queda dentro del cuadro; pellizca o usa el zoom
              para acercarla. Lo que queda dentro del cuadro es lo que se ve en la tarjeta. Con el
              teclado: flechas para mover, + y − para el zoom.
            </p>
          </div>
          <div className={styles.side}>
            <CropPreview src={src} box={box} />
            <CropControls
              zoom={crop.zoom}
              min={cropper.zoomRange.min}
              max={cropper.zoomRange.max}
              showWhole={crop.showWhole}
              onZoomChange={cropper.setZoom}
              onZoomIn={cropper.zoomIn}
              onZoomOut={cropper.zoomOut}
              onReset={cropper.reset}
              onShowWholeChange={cropper.setShowWhole}
            />
          </div>
        </div>
      )}
      <p className="visually-hidden" aria-live="polite" data-testid="crop-zoom-status">
        {cropper.zoomText}
      </p>
    </Modal>
  );
}
