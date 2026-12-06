import type { OpeningHoursEntry } from '@/shared/config';
import { formatOpeningTime } from '@/shared/format';
import { cx } from '@/shared/ui';
import styles from './OpeningHours.module.css';

export type OpeningHoursProps = {
  hours: readonly OpeningHoursEntry[];
  className?: string;
};

/** Horario de atención como lista de definiciones (días → horas): se lee bien con lector de pantalla. */
export function OpeningHours({ hours, className }: OpeningHoursProps) {
  return (
    <dl className={cx(styles.list, className)}>
      {hours.map((entry) => (
        <div key={entry.days} className={styles.row}>
          <dt>{entry.days}</dt>
          <dd>{formatOpeningTime(entry)}</dd>
        </div>
      ))}
    </dl>
  );
}
