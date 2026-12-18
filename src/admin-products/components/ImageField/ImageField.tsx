import { Camera, ImagePlus, Upload } from 'lucide-react';
import { useRef, useState, type DragEvent } from 'react';
import { Button, cx, Spinner } from '@/shared/ui';
import { IMAGE_TYPES } from '../../model';
import styles from './ImageField.module.css';

export type ImageFieldProps = {
  /** Foto actual o la recién elegida; null si no hay. */
  imageUrl: string | null;
  /** Nombre y peso de la foto recién elegida. */
  detail: string | null;
  processing: boolean;
  error: string | null;
  onPick: (file: File) => void;
  onRemove: () => void;
  /** Sin «Subir y editar fotos»: solo se ve la foto. */
  readOnly?: boolean;
};

/** Foto del producto (RF-29, RN-19): elegir, arrastrar, tomar con la cámara o pegar (Ctrl+V). */
export function ImageField({
  imageUrl,
  detail,
  processing,
  error,
  onPick,
  onRemove,
  readOnly = false,
}: ImageFieldProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !readOnly) onPick(file);
  };
  const pickFrom = (input: HTMLInputElement | null) => {
    const file = input?.files?.[0];
    if (file) onPick(file);
    if (input) input.value = '';
  };

  return (
    <div className={styles.field}>
      <div
        data-image-drop
        className={cx(styles.drop, dragging && styles.dragging, imageUrl && styles.filled)}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        {processing ? (
          <Spinner label="Preparando la foto" />
        ) : imageUrl ? (
          <img src={imageUrl} alt="Foto del producto" className={styles.image} />
        ) : (
          <div className={styles.empty}>
            <ImagePlus size={32} aria-hidden="true" />
            <p className={styles.emptyTitle}>Sin fotografía</p>
            {!readOnly && (
              <p className={styles.emptyText}>
                Arrastra una foto aquí o pégala con Ctrl+V (JPG, PNG o WebP). Antes de usarla, la
                encuadras en el cuadrado de la tarjeta.
              </p>
            )}
          </div>
        )}
      </div>
      {detail && <p className={styles.detail}>{detail}</p>}
      {imageUrl && !detail && !readOnly && (
        <p className={styles.detail}>Para cambiar el encuadre, vuelve a subir la foto.</p>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {!readOnly && (
        <div className={styles.actions}>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Upload size={16} aria-hidden="true" />}
            onClick={() => fileInput.current?.click()}
          >
            {imageUrl ? 'Reemplazar' : 'Elegir foto'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Camera size={16} aria-hidden="true" />}
            onClick={() => cameraInput.current?.click()}
            className={styles.camera}
          >
            Tomar foto
          </Button>
          {imageUrl && (
            <Button variant="ghost" size="sm" onClick={onRemove}>
              Quitar
            </Button>
          )}
        </div>
      )}
      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        hidden
        onChange={(e) => pickFrom(e.currentTarget)}
        data-testid="image-input"
      />
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => pickFrom(e.currentTarget)}
      />
    </div>
  );
}
