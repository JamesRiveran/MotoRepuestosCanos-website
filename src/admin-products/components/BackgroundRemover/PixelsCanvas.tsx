import { useEffect, useRef } from 'react';
import type { Pixels } from '../../model';
import { drawPixels } from './draw-pixels';
import styles from './BackgroundRemover.module.css';

/** La foto de la vista previa (antes o después de quitar el fondo). */
export function PixelsCanvas({ pixels }: { pixels: Pixels }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawPixels(ref.current, pixels);
  }, [pixels]);
  return (
    <canvas
      ref={ref}
      width={pixels.width}
      height={pixels.height}
      className={styles.canvas}
      aria-hidden="true"
      data-testid="bg-canvas"
    />
  );
}
