import { useId, type ComponentProps } from 'react';
import { cx } from '../internal/cx';
import fieldStyles from '../internal/Field.module.css';
import { describedBy } from '../internal/described-by';
import { FieldShell } from '../internal/FieldShell';
import styles from './Select.module.css';

export type SelectOption = { value: string; label: string };

export type SelectProps = Omit<ComponentProps<'select'>, 'children'> & {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
};

export function Select({
  label,
  options,
  placeholder,
  hint,
  error,
  id,
  required,
  className,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <FieldShell id={selectId} label={label} required={required} hint={hint} error={error}>
      <select
        id={selectId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(selectId, hint, error)}
        className={cx(fieldStyles.control, styles.select, className)}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
