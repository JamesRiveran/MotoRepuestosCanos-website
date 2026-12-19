import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { cx } from '../internal/cx';
import fieldStyles from '../internal/Field.module.css';
import { describedBy } from '../internal/described-by';
import { FieldShell } from '../internal/FieldShell';
import type { InputProps } from '../Input/Input';
import styles from './PasswordInput.module.css';

export const PASSWORD_TOGGLE_TEXTS = {
  show: 'Mostrar contraseña',
  hide: 'Ocultar contraseña',
} as const;

export type PasswordInputProps = Omit<InputProps, 'type'> & {
  /** current-password (inicio de sesión) o new-password (contraseña nueva). */
  autoComplete: 'current-password' | 'new-password';
  /** Si cambia (p. ej. un paso nuevo), la contraseña vuelve a ocultarse. */
  resetKey?: unknown;
  ref?: Ref<HTMLInputElement>;
};

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/**
 * Campo de contraseña con botón para mostrarla u ocultarla. Cada campo tiene su propio botón. El
 * botón no envía el formulario ni le quita el foco al campo (ni mueve el cursor); al enviar el
 * formulario o al cambiar `resetKey`, la contraseña vuelve a ocultarse.
 */
export function PasswordInput({
  label,
  hint,
  error,
  id,
  required,
  className,
  resetKey,
  ref,
  ...rest
}: PasswordInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [visible, setVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const selection = useRef<[number | null, number | null] | null>(null);

  // Al enviar el formulario (con o sin errores de validación) se vuelve a ocultar
  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const hide = () => setVisible(false);
    form.addEventListener('submit', hide);
    return () => form.removeEventListener('submit', hide);
  }, []);

  useEffect(() => setVisible(false), [resetKey]);

  // Cambiar el tipo puede mover el cursor en algunos navegadores: se deja donde estaba
  useLayoutEffect(() => {
    const input = inputRef.current;
    const saved = selection.current;
    selection.current = null;
    if (!input || !saved || document.activeElement !== input) return;
    const [start, end] = saved;
    if (start !== null && end !== null) input.setSelectionRange(start, end);
  }, [visible]);

  const toggle = () => {
    const input = inputRef.current;
    if (input) selection.current = [input.selectionStart, input.selectionEnd];
    setVisible((v) => !v);
  };

  const toggleLabel = visible ? PASSWORD_TOGGLE_TEXTS.hide : PASSWORD_TOGGLE_TEXTS.show;
  return (
    <FieldShell id={inputId} label={label} required={required} hint={hint} error={error}>
      <div className={styles.wrapper}>
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(inputId, hint, error)}
          className={cx(fieldStyles.control, styles.input, className)}
          {...rest}
          type={visible ? 'text' : 'password'}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          ref={(node) => {
            inputRef.current = node;
            assignRef(ref, node);
          }}
        />
        <button
          type="button"
          className={styles.toggle}
          aria-label={toggleLabel}
          aria-pressed={visible}
          aria-controls={inputId}
          title={toggleLabel}
          // Con ratón o toque el foco se queda en el campo; con teclado, en el botón
          onMouseDown={(event) => event.preventDefault()}
          onClick={toggle}
          disabled={rest.disabled}
        >
          {visible ? <EyeOff aria-hidden="true" size={20} /> : <Eye aria-hidden="true" size={20} />}
        </button>
      </div>
    </FieldShell>
  );
}
