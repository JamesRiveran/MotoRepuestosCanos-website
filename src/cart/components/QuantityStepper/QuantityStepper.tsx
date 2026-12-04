import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { cx } from '@/shared/ui';
import { MAX_QUANTITY, parseQuantityInput } from '../../model';
import styles from './QuantityStepper.module.css';

export type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  /** Nombre accesible del campo, p. ej. «Cantidad de Bujía NGK». */
  label?: string;
  size?: 'md' | 'lg';
  className?: string;
};

/**
 * Cantidad entera positiva (RN-06) con botones − y +. Mientras se escribe se acepta un campo
 * vacío; al salir, un valor inválido vuelve al último válido.
 */
export function QuantityStepper({
  value,
  onChange,
  label = 'Cantidad',
  size = 'md',
  className,
}: QuantityStepperProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = (text: string) => {
    setDraft(text);
    const parsed = parseQuantityInput(text);
    if (parsed !== null && parsed !== value) onChange(parsed);
  };

  return (
    <div className={cx(styles.stepper, styles[size], className)} role="group" aria-label={label}>
      <button
        type="button"
        className={styles.button}
        aria-label="Disminuir cantidad"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        <Minus size={18} aria-hidden="true" />
      </button>
      <input
        className={styles.input}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        aria-label={label}
        value={draft ?? String(value)}
        onChange={(event) => commit(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={() => setDraft(null)}
      />
      <button
        type="button"
        className={styles.button}
        aria-label="Aumentar cantidad"
        disabled={value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
      >
        <Plus size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
