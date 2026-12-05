import { X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { searchCategories, type CategoryOption } from '../../model';
import styles from './CategoryPicker.module.css';

export type CategoryPickerProps = {
  options: readonly CategoryOption[];
  value: readonly string[];
  onChange: (ids: string[]) => void;
  error?: string;
};

const MAX_RESULTS = 8;

/** Una o más categorías del árbol (RN-04), buscadas por cualquier parte de su ruta, sin tildes. */
export function CategoryPicker({ options, value, onChange, error }: CategoryPickerProps) {
  const id = useId();
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const results = searchCategories(options, query)
    .filter((o) => !value.includes(o.id))
    .slice(0, MAX_RESULTS);

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        Categorías
        <span aria-hidden="true" className={styles.required}>
          *
        </span>{' '}
        <span className={styles.muted}>(una o más)</span>
      </label>
      {value.length > 0 && (
        <ul className={styles.chips} aria-label="Categorías elegidas">
          {value.map((categoryId) => (
            <li key={categoryId} className={styles.chip}>
              {byId.get(categoryId)?.label ?? 'Categoría'}
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v !== categoryId))}
                aria-label={`Quitar ${byId.get(categoryId)?.label ?? 'categoría'}`}
                className={styles.remove}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Buscar categoría para agregar (p. ej. «frenos»)"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={styles.input}
      />
      {query.trim() && (
        <ul className={styles.results} aria-label="Categorías encontradas">
          {results.length === 0 && (
            <li className={styles.muted}>No hay categorías con ese nombre.</li>
          )}
          {results.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                className={styles.result}
                onClick={() => {
                  onChange([...value, option.id]);
                  setQuery('');
                }}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <span id={`${id}-error`} role="alert" className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}
