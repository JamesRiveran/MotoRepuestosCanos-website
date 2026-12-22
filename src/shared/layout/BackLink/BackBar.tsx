import type { BackFallback } from './back-target';
import { BackLink } from './BackLink';
import styles from './BackLink.module.css';

export type BackBarProps = { fallback: BackFallback };

/** Franja del botón «Volver» debajo del encabezado, alineada a la izquierda con el contenido. */
export function BackBar({ fallback }: BackBarProps) {
  return (
    <div className={styles.bar} data-back-bar="">
      <div className="container">
        <BackLink fallback={fallback} />
      </div>
    </div>
  );
}
