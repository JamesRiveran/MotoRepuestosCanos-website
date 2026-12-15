import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useId } from 'react';
import { Button, IconButton, Switch } from '@/shared/ui';
import { zoomLabel } from '../../model';
import styles from './ImageCropper.module.css';

export type CropControlsProps = {
  zoom: number;
  min: number;
  max: number;
  showWhole: boolean;
  onZoomChange: (zoom: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  onShowWholeChange: (on: boolean) => void;
};

/** Zoom (deslizador y botones), «Mostrar completa» y «Restablecer». */
export function CropControls(props: CropControlsProps) {
  const sliderId = useId();
  const atMin = props.zoom <= props.min + 0.001;
  const atMax = props.zoom >= props.max - 0.001;
  return (
    <div className={styles.controls}>
      <div className={styles.zoom}>
        <label htmlFor={sliderId} className={styles.zoomLabel}>
          Zoom <span className={styles.zoomValue}>{zoomLabel(props.zoom)}</span>
        </label>
        <div className={styles.zoomRow}>
          <IconButton
            label="Alejar"
            icon={<ZoomOut size={20} aria-hidden="true" />}
            onClick={props.onZoomOut}
            disabled={atMin}
          />
          <input
            id={sliderId}
            type="range"
            min={props.min}
            max={props.max}
            step={0.01}
            value={props.zoom}
            aria-valuetext={zoomLabel(props.zoom)}
            onChange={(event) => props.onZoomChange(Number(event.currentTarget.value))}
            className={styles.slider}
          />
          <IconButton
            label="Acercar"
            icon={<ZoomIn size={20} aria-hidden="true" />}
            onClick={props.onZoomIn}
            disabled={atMax}
          />
        </div>
      </div>
      <div className={styles.whole}>
        <Switch
          checked={props.showWhole}
          onCheckedChange={props.onShowWholeChange}
          label="Mostrar completa"
        />
        <p className={styles.hint}>
          Encaja toda la foto en el cuadrado, con márgenes transparentes. Útil para productos largos
          (escapes, manubrios).
        </p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        leftIcon={<RotateCcw size={16} aria-hidden="true" />}
        onClick={props.onReset}
        className={styles.reset}
      >
        Restablecer
      </Button>
    </div>
  );
}
