import type { KeyboardEvent, MouseEvent } from 'react';
import { cx } from '@/shared/ui';
import type { BackgroundRemoverController } from '../../hooks';
import { PixelsCanvas } from './PixelsCanvas';
import styles from './BackgroundRemover.module.css';

const MOVES: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * Vista previa: la foto sobre cuadros o sobre el fondo de la tarjeta. Con una herramienta activa,
 * tocarla elige el color del fondo o quita una zona; con el teclado, las flechas mueven el punto y
 * Enter lo aplica.
 */
export function BackgroundStage({
  remover,
  describedBy,
}: {
  remover: BackgroundRemoverController;
  describedBy: string;
}) {
  const { shown, tool, cursor, backdrop } = remover;
  const active = tool !== 'none';

  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    if (!active) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) return;
    remover.applyAt({
      x: (event.clientX - box.left) / box.width,
      y: (event.clientY - box.top) / box.height,
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!active) return;
    const move = MOVES[event.key];
    const step = event.shiftKey ? 0.1 : 0.02;
    if (move) remover.moveCursor(move[0] * step, move[1] * step);
    else if (event.key === 'Enter' || event.key === ' ') remover.applyAtCursor();
    else return;
    event.preventDefault();
  };

  return (
    <div
      className={styles.stage}
      role="application"
      aria-roledescription="vista previa"
      aria-label="Vista previa de la foto"
      aria-describedby={describedBy}
      tabIndex={0}
      data-autofocus
      onKeyDown={onKeyDown}
      data-testid="bg-stage"
    >
      <div
        className={cx(styles.photo, styles[backdrop], active && styles.picking)}
        onClick={onClick}
        data-testid="bg-photo"
      >
        {shown && <PixelsCanvas pixels={shown} />}
        {active && (
          <span
            className={styles.cursor}
            style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }}
            aria-hidden="true"
          />
        )}
      </div>
    </div>
  );
}
