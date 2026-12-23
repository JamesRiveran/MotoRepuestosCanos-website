import { X } from 'lucide-react';
import { useState } from 'react';
import { useAfterLoad } from '@/shared/layout';
import { cx } from '@/shared/ui';
import type { ActiveFilter, CatalogFilters } from '../../model';
import styles from './ActiveFilters.module.css';

export type ActiveFiltersProps = {
  chips: ActiveFilter[];
  onChange: (filters: CatalogFilters) => void;
  onClear: () => void;
};

/** Margen después de la carga: los chips que ya estaban al entrar no se animan (fase 5). */
const ENTER_AFTER_MS = 1000;

/** Filtros activos como chips que se pueden quitar, y «Limpiar filtros» (RF-47). */
export function ActiveFilters({ chips, onChange, onClear }: ActiveFiltersProps) {
  const loaded = useAfterLoad(ENTER_AFTER_MS);
  if (chips.length === 0) return null;
  return (
    <div className={styles.bar}>
      <h2 className="visually-hidden">Filtros activos</h2>
      <ul className={styles.list}>
        {chips.map((chip) => (
          <Chip key={chip.key} chip={chip} animate={loaded} onChange={onChange} />
        ))}
      </ul>
      <button type="button" className={styles.clear} onClick={onClear}>
        Limpiar filtros
      </button>
    </div>
  );
}

type ChipProps = {
  chip: ActiveFilter;
  /** Si el chip aparece después de la carga, entra con un fundido corto. */
  animate: boolean;
  onChange: (filters: CatalogFilters) => void;
};

function Chip({ chip, animate, onChange }: ChipProps) {
  // Se decide al montar: un chip que ya estaba no empieza a animarse cuando termina la carga
  const [enters] = useState(animate);
  return (
    <li className={cx(enters && styles.enter)} data-enter={enters || undefined}>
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
  );
}
