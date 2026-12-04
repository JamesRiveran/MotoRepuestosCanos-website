import { useId, type ComponentProps } from 'react';
import { cx } from '../internal/cx';
import fieldStyles from '../internal/Field.module.css';
import { describedBy } from '../internal/described-by';
import { FieldShell } from '../internal/FieldShell';

export type InputProps = ComponentProps<'input'> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Input({ label, hint, error, id, required, className, ...rest }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <FieldShell id={inputId} label={label} required={required} hint={hint} error={error}>
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(inputId, hint, error)}
        className={cx(fieldStyles.control, className)}
        {...rest}
      />
    </FieldShell>
  );
}
