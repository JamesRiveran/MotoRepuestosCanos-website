import { Button } from '@/shared/ui';
import styles from './BulkBar.module.css';

export type BulkBarProps = {
  selectedCount: number;
  /** Total de productos que cumplen los filtros actuales. */
  filteredTotal: number;
  filtered: boolean;
  busy: boolean;
  onSelected: (isActive: boolean) => void;
  onAllFiltered: (isActive: boolean) => void;
  onClear: () => void;
};

/** Publicar u ocultar por lotes: los seleccionados o todos los resultados del filtro (RF-38). */
export function BulkBar({
  selectedCount,
  filteredTotal,
  filtered,
  busy,
  onSelected,
  onAllFiltered,
  onClear,
}: BulkBarProps) {
  const one = filteredTotal === 1;
  const scope = filtered
    ? one
      ? 'el producto del filtro'
      : `los ${filteredTotal} del filtro`
    : one
      ? 'el producto'
      : `los ${filteredTotal}`;
  return (
    <div className={styles.bar} aria-label="Acciones por lote" role="group">
      {selectedCount > 0 ? (
        <>
          <span className={styles.count}>
            {selectedCount === 1 ? '1 seleccionado' : `${selectedCount} seleccionados`}
          </span>
          <Button size="sm" onClick={() => onSelected(true)} disabled={busy}>
            Publicar
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onSelected(false)} disabled={busy}>
            Ocultar
          </Button>
          <Button size="sm" variant="ghost" onClick={onClear} disabled={busy}>
            Quitar selección
          </Button>
        </>
      ) : (
        filteredTotal > 0 && (
          <>
            <span className={styles.count}>Todos los resultados:</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onAllFiltered(true)}
              disabled={busy}
            >
              Publicar {scope}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onAllFiltered(false)}
              disabled={busy}
            >
              Ocultar {scope}
            </Button>
          </>
        )
      )}
    </div>
  );
}
