import { useState, type KeyboardEvent } from 'react';
import { Input } from '@/shared/ui';
import { noTagMatchesText, showTagSearch, tagOptions, TAG_SEARCH_LABEL } from '../../model';
import { FacetGroup } from '../FacetGroup/FacetGroup';
import styles from './TagFacet.module.css';

export type TagFacetProps = {
  /** Todas las etiquetas de la categoría, de la más usada a la menos. */
  tags: string[];
  selected: string[];
  /** Hay una sección o categoría elegida (cambia el aviso sin coincidencias). */
  inSection: boolean;
  onToggle: (value: string) => void;
};

/**
 * Filtro «Marca o modelo» (RF-47) con un campo para escribir (v2.16): busca sin tildes ni
 * mayúsculas entre todas las etiquetas de la sección. Las marcadas siguen visibles aunque no
 * coincidan. Cada copia (barra lateral y panel del móvil) guarda su propio texto.
 */
export function TagFacet({ tags, selected, inSection, onToggle }: TagFacetProps) {
  const [query, setQuery] = useState('');
  const searchable = showTagSearch(tags);
  const term = searchable ? query : '';
  const options = tagOptions(tags, term);
  const noMatches = term.trim() !== '' && options.length === 0;

  // Escape borra el texto; si ya está vacío, deja que el panel del móvil se cierre.
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && query !== '') {
      event.preventDefault();
      event.stopPropagation();
      setQuery('');
    }
  };

  return (
    <FacetGroup
      title="Marca o modelo"
      options={options}
      selected={selected}
      onToggle={onToggle}
      footer={
        searchable && (
          <p role="status" className={styles.empty}>
            {noMatches ? noTagMatchesText(term, inSection) : ''}
          </p>
        )
      }
    >
      {searchable && (
        <div className={styles.search}>
          <Input
            type="search"
            label={TAG_SEARCH_LABEL}
            value={query}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
      )}
    </FacetGroup>
  );
}
