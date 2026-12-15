import { Eraser, Pipette, Undo2 } from 'lucide-react';
import { useId } from 'react';
import { Button, Switch } from '@/shared/ui';
import type { BackgroundRemoverController } from '../../hooks';
import { TOLERANCE } from '../../model';
import { ChoiceGroup } from './ChoiceGroup';
import styles from './BackgroundRemover.module.css';

const VIEWS = [
  { value: 'after', label: 'Después' },
  { value: 'before', label: 'Antes' },
] as const;
const BACKDROPS = [
  { value: 'checker', label: 'Cuadros' },
  { value: 'light', label: 'Tarjeta (modo claro)' },
  { value: 'dark', label: 'Tarjeta (modo oscuro)' },
] as const;

/** Color del fondo, herramientas para tocar la foto, tolerancia, sombras y vista previa. */
export function BackgroundControls({ remover }: { remover: BackgroundRemoverController }) {
  const sliderId = useId();
  const { color } = remover;
  return (
    <div className={styles.controls}>
      <div className={styles.group}>
        <p className={styles.colorRow}>
          {color && (
            <span
              className={styles.swatch}
              style={{ background: `rgb(${color.r} ${color.g} ${color.b})` }}
              aria-hidden="true"
            />
          )}
          Fondo: <strong>{remover.colorText}</strong>
        </p>
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={remover.tool === 'color'}
          leftIcon={<Pipette size={16} aria-hidden="true" />}
          onClick={() => remover.toggleTool('color')}
        >
          Cambiar color (toca el fondo)
        </Button>
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={remover.tool === 'zone'}
          leftIcon={<Eraser size={16} aria-hidden="true" />}
          onClick={() => remover.toggleTool('zone')}
        >
          Quitar también una zona (toca)
        </Button>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Undo2 size={16} aria-hidden="true" />}
          onClick={remover.undo}
          disabled={!remover.canUndo}
        >
          Deshacer
        </Button>
      </div>
      <div className={styles.group}>
        <label htmlFor={sliderId} className={styles.label}>
          Tolerancia <span className={styles.value}>{remover.tolerance}</span>
        </label>
        <input
          id={sliderId}
          type="range"
          min={TOLERANCE.min}
          max={TOLERANCE.max}
          step={TOLERANCE.step}
          value={remover.tolerance}
          onChange={(event) => remover.setTolerance(Number(event.currentTarget.value))}
          className={styles.slider}
        />
        <p className={styles.hint}>Súbela si queda fondo; bájala si se lleva parte del producto.</p>
      </div>
      <div className={styles.group}>
        <Switch
          checked={remover.removeShadows}
          onCheckedChange={remover.setRemoveShadows}
          label="Quitar sombras"
        />
        <p className={styles.hint}>
          Para sombras suaves sobre fondos claros. Revisa que no se lleve partes grises del
          producto.
        </p>
      </div>
      <ChoiceGroup legend="Ver" value={remover.view} options={VIEWS} onChange={remover.setView} />
      <ChoiceGroup
        legend="Fondo de la vista previa"
        value={remover.backdrop}
        options={BACKDROPS}
        onChange={remover.setBackdrop}
      />
    </div>
  );
}
