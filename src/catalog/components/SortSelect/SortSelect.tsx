import { ChevronDown } from 'lucide-react';
import { cx } from '@/shared/ui';
import { isSortOption, SORT_OPTIONS, type SortOption } from '../../model';
import styles from './SortSelect.module.css';

export type SortSelectProps = {
  value: SortOption;
  onChange: (sort: SortOption) => void;
  className?: string;
};

/** Orden de los resultados: más recientes, precio y nombre (RF-07 a RF-09). */
export function SortSelect({ value, onChange, className }: SortSelectProps) {
  return (
    <label className={cx(styles.wrapper, className)}>
      <span className={styles.label}>Ordenar</span>
      <select
        className={styles.select}
        value={value}
        onChange={(event) => {
          if (isSortOption(event.target.value)) onChange(event.target.value);
        }}
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown size={18} aria-hidden="true" className={styles.chevron} />
    </label>
  );
}
