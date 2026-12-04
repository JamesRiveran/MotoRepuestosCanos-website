import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/ui';
import styles from './Pagination.module.css';

export type PaginationProps = {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
};

/** Anterior / siguiente con la página actual. Con una sola página no se muestra. */
export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Páginas de resultados" className={styles.pagination}>
      <Button
        variant="secondary"
        leftIcon={<ChevronLeft size={18} aria-hidden="true" />}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Anterior
      </Button>
      <p className={styles.status} aria-live="polite">
        Página {page} de {pageCount}
      </p>
      <Button
        variant="secondary"
        rightIcon={<ChevronRight size={18} aria-hidden="true" />}
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
      >
        Siguiente
      </Button>
    </nav>
  );
}
