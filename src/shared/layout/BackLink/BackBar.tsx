import { cx } from '@/shared/ui';
import type { BackFallback } from './back-target';
import { BackLink } from './BackLink';
import styles from './BackLink.module.css';

export type BackBarProps = {
  fallback: BackFallback;
  /** Recibe el hueco de las migas de pan de la página (`BackBarCrumbs`). */
  crumbsSlotRef?: (element: HTMLElement | null) => void;
};

/**
 * Franja del botón «Volver» debajo del encabezado, alineada a la izquierda con el contenido; a su
 * derecha, en el mismo renglón, las migas de pan de la página (AV1, v2.25).
 */
export function BackBar({ fallback, crumbsSlotRef }: BackBarProps) {
  return (
    <div className={styles.bar} data-back-bar="">
      <div className={`container ${styles.row}`}>
        <BackLink fallback={fallback} />
        {/*
         * Mientras la página no sabe a dónde lleva «Volver», sus migas tampoco se ven: al saberlo el
         * botón cambia de ancho y aparecen en ese mismo cuadro, sin moverse (CLS 0).
         */}
        <div
          ref={crumbsSlotRef}
          className={cx(styles.crumbsSlot, fallback.pending === true && styles.waiting)}
          data-back-crumbs=""
        />
      </div>
    </div>
  );
}
