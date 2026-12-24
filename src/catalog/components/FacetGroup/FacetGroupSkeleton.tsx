import { Skeleton, skeletonZone, type SkeletonState } from '@/shared/ui';
import styles from './FacetGroup.module.css';

export type FacetGroupSkeletonProps = {
  /** El título es fijo («Marca o modelo»): se muestra de una vez. */
  title: string;
  state: SkeletonState;
  rows?: number;
};

/** Grupo de casillas mientras llegan los valores (v2.24): filas de 36 px, como `Checkbox`. */
export function FacetGroupSkeleton({ title, state, rows = 6 }: FacetGroupSkeletonProps) {
  return (
    <div className={styles.group} {...skeletonZone(state)}>
      <p className={styles.title}>{title}</p>
      <div className={styles.options} aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <span key={index} className={styles.skeletonRow}>
            <Skeleton className={styles.skeletonBox} />
            <Skeleton style={{ width: `${70 - (index % 3) * 15}%` }} />
          </span>
        ))}
      </div>
    </div>
  );
}
