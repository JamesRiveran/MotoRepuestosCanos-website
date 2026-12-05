import { useId, type ComponentProps } from 'react';
import { cx } from '../internal/cx';
import fieldStyles from '../internal/Field.module.css';
import { describedBy } from '../internal/described-by';
import { FieldShell } from '../internal/FieldShell';
import styles from './Textarea.module.css';

export type TextareaProps = ComponentProps<'textarea'> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Textarea({
  label,
  hint,
  error,
  id,
  required,
  className,
  rows = 4,
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  return (
    <FieldShell id={textareaId} label={label} required={required} hint={hint} error={error}>
      <textarea
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(textareaId, hint, error)}
        className={cx(fieldStyles.control, styles.textarea, className)}
        {...rest}
      />
    </FieldShell>
  );
}
