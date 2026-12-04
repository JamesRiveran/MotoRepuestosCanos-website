import { Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import styles from './CatalogSearchBox.module.css';

export type CatalogSearchBoxProps = {
  /** Texto buscado actualmente (el de la URL). */
  value: string;
  onSearch: (q: string) => void;
};

/** Buscador del catálogo: busca por nombre, SKU, descripción o marca y modelo al presionar Enter (RF-05). */
export function CatalogSearchBox({ value, onSearch }: CatalogSearchBoxProps) {
  const [draft, setDraft] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);

  // Si la búsqueda cambia desde fuera (chip quitado, «atrás»), el campo la refleja
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(value);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(draft.trim());
  }

  return (
    <form role="search" className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor="catalog-search" className="visually-hidden">
        Buscar en el catálogo
      </label>
      <Search size={18} aria-hidden="true" className={styles.icon} />
      <input
        id="catalog-search"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Nombre, SKU, marca o modelo de moto"
        className={styles.input}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="submit" className={styles.submit}>
        Buscar
      </button>
    </form>
  );
}
