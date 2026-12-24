import { useId, useRef } from 'react';
import { useNavigate } from 'react-router';
import { cx, Drawer } from '@/shared/ui';
import { HeaderSearchForm } from '../components/HeaderSearch/HeaderSearchForm';
import { HeaderSearchResults } from '../components/HeaderSearch/HeaderSearchResults';
import { useHeaderSearch } from '../hooks';
import styles from './HeaderSearch.module.css';

export type HeaderSearchProps = {
  open: boolean;
  onClose: () => void;
};

/**
 * Panel de la lupa del encabezado (RF-46). Lo monta el layout público; solo consulta mientras está abierto.
 * Vive en pages/ porque, como una página, conecta hooks con componentes.
 */
export function HeaderSearch({ open, onClose }: HeaderSearchProps) {
  if (!open) return null;
  return <HeaderSearchDialog onClose={onClose} />;
}

function HeaderSearchDialog({ onClose }: { onClose: () => void }) {
  const search = useHeaderSearch();
  const navigate = useNavigate();
  const resultsId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const pickSuggestion = (term: string) => {
    search.setTerm(term);
    inputRef.current?.focus();
  };

  const showAll = () => {
    onClose();
    navigate(search.allResultsHref);
  };

  return (
    <Drawer open onClose={onClose} title="Buscar productos" side="top" closeOnBack>
      <div className={cx('container', styles.sheet)}>
        <HeaderSearchForm
          sections={search.sections}
          cat={search.cat}
          onCatChange={search.setCat}
          term={search.term}
          onTermChange={search.setTerm}
          onSubmit={showAll}
          resultsId={resultsId}
          inputRef={inputRef}
        />
        <HeaderSearchResults
          id={resultsId}
          status={search.status}
          term={search.term.trim()}
          results={search.results}
          total={search.total}
          suggestions={search.suggestions}
          onSuggestion={pickSuggestion}
          allResultsHref={search.allResultsHref}
          onNavigate={onClose}
          onRetry={search.retry}
        />
      </div>
    </Drawer>
  );
}
