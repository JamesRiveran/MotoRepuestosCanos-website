import { Search } from 'lucide-react';
import { useId, type FormEvent, type Ref } from 'react';
import styles from './HeaderSearch.module.css';

export type SectionOption = { slug: string; name: string };

export type HeaderSearchFormProps = {
  sections: SectionOption[];
  cat: string;
  onCatChange: (cat: string) => void;
  term: string;
  onTermChange: (term: string) => void;
  /** Enter: ir a todos los resultados. */
  onSubmit: () => void;
  /** Permite devolver el foco al campo (p. ej. al elegir una sugerencia). */
  inputRef?: Ref<HTMLInputElement>;
  /** id de la lista de resultados que el campo controla. */
  resultsId: string;
};

/** Filtro por sección y campo de texto de la lupa del encabezado (RF-46). */
export function HeaderSearchForm({
  sections,
  cat,
  onCatChange,
  term,
  onTermChange,
  onSubmit,
  resultsId,
  inputRef,
}: HeaderSearchFormProps) {
  const selectId = useId();
  const inputId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form role="search" className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.scope}>
        <label htmlFor={selectId} className={styles.scopeLabel}>
          En
        </label>
        <select
          id={selectId}
          className={styles.scopeSelect}
          value={cat}
          onChange={(event) => onCatChange(event.target.value)}
        >
          <option value="">Todas las categorías</option>
          {sections.map((section) => (
            <option key={section.slug} value={section.slug}>
              {section.name}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor={inputId} className="visually-hidden">
          Buscar productos
        </label>
        <Search size={20} aria-hidden="true" className={styles.fieldIcon} />
        <input
          id={inputId}
          ref={inputRef}
          data-autofocus
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          aria-controls={resultsId}
          placeholder="Nombre, SKU, marca o modelo de moto"
          className={styles.input}
          value={term}
          onChange={(event) => onTermChange(event.target.value)}
        />
      </div>
    </form>
  );
}
