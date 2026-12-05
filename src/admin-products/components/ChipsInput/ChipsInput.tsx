import { X } from 'lucide-react';
import { useId, useState, type KeyboardEvent } from 'react';
import styles from './ChipsInput.module.css';

export type ChipsInputProps = {
  label: string;
  hint?: string;
  values: readonly string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  /** Sugerencias para el texto que se está escribiendo. */
  suggestions?: readonly string[];
  onQueryChange?: (query: string) => void;
};

const same = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'accent' }) === 0;

/** Lista de palabras (etiquetas, colores): Enter o coma agrega; la × quita. Sin repetidos. */
export function ChipsInput({
  label,
  hint,
  values,
  onChange,
  placeholder,
  suggestions = [],
  onQueryChange,
}: ChipsInputProps) {
  const id = useId();
  const [text, setText] = useState('');
  const setQuery = (value: string) => {
    setText(value);
    onQueryChange?.(value);
  };

  const add = (raw: string) => {
    const value = raw.trim().replace(/,$/, '').trim();
    if (value && !values.some((v) => same(v, value))) onChange([...values, value]);
    setQuery('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(text);
    } else if (event.key === 'Backspace' && text === '' && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  const visibleSuggestions = suggestions.filter((s) => !values.some((v) => same(v, s))).slice(0, 6);

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.box}>
        {values.map((value) => (
          <span key={value} className={styles.chip}>
            {value}
            <button
              type="button"
              className={styles.remove}
              onClick={() => onChange(values.filter((v) => v !== value))}
              aria-label={`Quitar ${value}`}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => text.trim() && add(text)}
          placeholder={placeholder}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={styles.input}
        />
      </div>
      {text.trim() && visibleSuggestions.length > 0 && (
        <ul className={styles.suggestions} aria-label="Sugerencias">
          {visibleSuggestions.map((s) => (
            <li key={s}>
              <button
                type="button"
                className={styles.suggestion}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => add(s)}
              >
                {s}
              </button>
            </li>
          ))}
        </ul>
      )}
      {hint && (
        <span id={`${id}-hint`} className={styles.hint}>
          {hint}
        </span>
      )}
    </div>
  );
}
