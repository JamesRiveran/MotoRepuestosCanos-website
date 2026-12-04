import { X } from 'lucide-react';
import type { ActiveFilter, CatalogFilters } from '../../model';
import styles from './ActiveFilters.module.css';

export type ActiveFiltersProps = {
  chips: ActiveFilter[];
  onChange: (filters: CatalogFilters) => void;
  onClear: () => void;
};

/** Filtros activos como chips que se pueden quitar, y «Limpiar filtros» (RF-47). */
export function ActiveFilters({ chips, onChange, onClear }: ActiveFiltersProps) {
  if (chips.length === 0) return null;
  return (
    <div className={styles.bar}>
      <h2 className="visually-hidden">Filtros activos</h2>
      <ul className={styles.list}>
        {chips.map((chip) => (
          <li key={chip.key}>
            <button
              type="button"
              className={styles.chip}
              aria-label={`Quitar filtro ${chip.label}`}
              onClick={() => onChange(chip.without)}
            >
              {chip.label}
              <X size={14} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className={styles.clear} onClick={onClear}>
        Limpiar filtros
      </button>
    </div>
  );
}
