import { useState } from 'react';
import { routes } from '@/shared/config';
import { catalogSearch, EMPTY_FILTERS, quickSearchStatus } from '../model';
import { useCategoryTree } from './useCategoryTree';
import { useFacets } from './useFacets';
import { useQuickSearch } from './useQuickSearch';

const SUGGESTION_COUNT = 8;

/** Estado de la lupa del encabezado: sección, texto, resultados inmediatos y sugerencias (RF-46). */
export function useHeaderSearch() {
  const [term, setTerm] = useState('');
  const [cat, setCat] = useState('');
  const quick = useQuickSearch(term, cat);
  const { data: tree = [] } = useCategoryTree();
  const { facets } = useFacets(cat);
  const trimmed = term.trim();

  return {
    term,
    setTerm,
    cat,
    setCat,
    status: quickSearchStatus({
      term: trimmed,
      pending: quick.pending,
      isFetching: quick.isFetching,
      isError: quick.isError,
      resultCount: quick.items.length,
      total: quick.total,
    }),
    results: quick.items,
    total: quick.total,
    retry: () => void quick.refetch(),
    sections: tree.map((node) => ({ slug: node.slug, name: node.name })),
    /** Sugerencias frecuentes: las marcas y modelos más usados de la sección. */
    suggestions: facets.tags.slice(0, SUGGESTION_COUNT),
    allResultsHref: `${routes.catalog}${catalogSearch({ ...EMPTY_FILTERS, q: trimmed, cat })}`,
  };
}
