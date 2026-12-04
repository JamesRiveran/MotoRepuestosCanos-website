import { useId } from 'react';
import { Checkbox } from '@/shared/ui';
import styles from './FacetGroup.module.css';

export type FacetGroupProps = {
  title: string;
  /** Valores disponibles; los elegidos que ya no estén en la lista se siguen mostrando. */
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  formatLabel?: (value: string) => string;
};

/** Grupo de casillas de un filtro (marca o modelo, talla, color). Sin valores, no se muestra. */
export function FacetGroup({ title, options, selected, onToggle, formatLabel }: FacetGroupProps) {
  const titleId = useId();
  const values = [...options, ...selected.filter((value) => !options.includes(value))];
  if (values.length === 0) return null;

  return (
    <fieldset className={styles.group} aria-labelledby={titleId}>
      <legend id={titleId} className={styles.title}>
        {title}
      </legend>
      <div className={styles.options}>
        {values.map((value) => (
          <Checkbox
            key={value}
            label={formatLabel ? formatLabel(value) : value}
            checked={selected.includes(value)}
            onChange={() => onToggle(value)}
          />
        ))}
      </div>
    </fieldset>
  );
}
