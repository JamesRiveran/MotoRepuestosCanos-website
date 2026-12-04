import { cx } from '../internal/cx';
import styles from './Spinner.module.css';

export type SpinnerProps = {
  size?: 'sm' | 'md' | 'lg';
  /** Texto para lectores de pantalla. Cadena vacía = decorativo (p. ej. dentro de un botón). */
  label?: string;
  className?: string;
};

export function Spinner({ size = 'md', label = 'Cargando', className }: SpinnerProps) {
  const decorative = label === '';
  return (
    <span
      role={decorative ? undefined : 'status'}
      aria-hidden={decorative || undefined}
      className={cx(styles.spinner, styles[size], className)}
    >
      {!decorative && <span className="visually-hidden">{label}</span>}
    </span>
  );
}
