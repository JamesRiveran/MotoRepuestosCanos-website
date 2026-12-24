import type { CSSProperties } from 'react';
import { cx } from '../internal/cx';
import styles from './Skeleton.module.css';

export type SkeletonProps = {
  /** `box`: recuadro (foto, mosaico); `line`: una línea de texto; `pill`: botón o chip. */
  shape?: 'box' | 'line' | 'pill';
  /** Recuadro de una foto de producto: el fondo claro de los dos temas (v2.12). */
  photo?: boolean;
  className?: string;
  style?: CSSProperties;
};

/** Pieza del skeleton. Siempre decorativa: el aviso, si lo hay, lo da la zona que carga. */
export function Skeleton({ shape = 'line', photo = false, className, style }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cx(styles.skeleton, styles[shape], photo && styles.photo, className)}
      style={style}
    />
  );
}
