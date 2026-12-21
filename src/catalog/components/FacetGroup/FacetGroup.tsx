import { useId, type ReactNode } from 'react';
import { Checkbox } from '@/shared/ui';
import styles from './FacetGroup.module.css';

export type FacetGroupProps = {
  title: string;
  /** Valores disponibles; los elegidos que ya no estén en la lista se siguen mostrando. */
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  formatLabel?: (value: string) => string;
  /** Controles entre el título y las casillas (p. ej. el campo de «Marca o modelo», v2.16). */
  children?: ReactNode;
  /** Aviso debajo de las casillas (p. ej. «No encontramos…»). */
  footer?: ReactNode;
};

/**
 * Grupo de casillas de un filtro (marca o modelo, talla, color). Sin valores ni controles, no se
 * muestra.
 */
export function FacetGroup({
  title,
  options,
  selected,
  onToggle,
  formatLabel,
  children,
  footer,
}: FacetGroupProps) {
  const titleId = useId();
  const values = [...options, ...selected.filter((value) => !options.includes(value))];
  if (values.length === 0 && !children) return null;

  return (
    <fieldset className={styles.group} aria-labelledby={titleId}>
      <legend id={titleId} className={styles.title}>
        {title}
      </legend>
      {children}
      {values.length > 0 && (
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
      )}
      {footer}
    </fieldset>
  );
}
