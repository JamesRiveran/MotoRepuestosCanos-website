import { Button } from '@/shared/ui';
import styles from './ListPagination.module.css';

export type ListPaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
};

export function ListPagination({ page, pageSize, total, onPage }: ListPaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav className={styles.pagination} aria-label="Páginas del listado">
      <span className={styles.summary}>
        {from}–{to} de {total} {total === 1 ? 'producto' : 'productos'}
      </span>
      <div className={styles.buttons}>
        <Button size="sm" variant="secondary" onClick={() => onPage(page - 1)} disabled={page <= 1}>
          Anterior
        </Button>
        <span aria-current="page">
          Página {page} de {pages}
        </span>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
}
