import { useId, type ComponentProps } from 'react';
import { cx } from '../internal/cx';
import styles from './Checkbox.module.css';

export type CheckboxProps = Omit<ComponentProps<'input'>, 'type'> & {
  label: string;
};

export function Checkbox({ label, id, className, ...rest }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <label htmlFor={inputId} className={cx(styles.wrapper, className)}>
      <input id={inputId} type="checkbox" className={styles.input} {...rest} />
      <span>{label}</span>
    </label>
  );
}
