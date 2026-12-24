import { Link } from 'react-router';
import { routes } from '@/shared/config';
import { formatColones } from '@/shared/format';
import { Button, ButtonLink, Skeleton, skeletonZone, useSkeletonVisibility } from '@/shared/ui';
import { formatProductCount, type CatalogProduct, type QuickSearchStatus } from '../../model';
import { ProductThumb } from '../ProductThumb/ProductThumb';
import styles from './HeaderSearch.module.css';

export type HeaderSearchResultsProps = {
  id: string;
  status: QuickSearchStatus;
  term: string;
  results: CatalogProduct[];
  total: number;
  /** Sugerencias frecuentes (marcas y modelos más usados) mientras no se escribe. */
  suggestions: string[];
  onSuggestion: (term: string) => void;
  /** Enlace a /productos con la búsqueda completa. */
  allResultsHref: string;
  onNavigate: () => void;
  onRetry: () => void;
};

/** Resultados inmediatos, sugerencias y acceso a todos los resultados (RF-46). */
export function HeaderSearchResults(props: HeaderSearchResultsProps) {
  const { id, status, term, results, total, suggestions, onSuggestion, onNavigate } = props;
  // v2.24: filas skeleton con la forma de un resultado, solo si la búsqueda pasa de 200 ms
  const skeleton = useSkeletonVisibility(status === 'loading');

  return (
    <div id={id} className={styles.results} aria-live="polite">
      {status === 'idle' && suggestions.length > 0 && (
        <section aria-label="Búsquedas sugeridas">
          <h3 className={styles.heading}>Búsquedas frecuentes</h3>
          <ul className={styles.suggestions}>
            {suggestions.map((tag) => (
              <li key={tag}>
                <button
                  type="button"
                  className={styles.suggestion}
                  onClick={() => onSuggestion(tag)}
                >
                  {tag}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {skeleton && (
        <div {...skeletonZone(skeleton, 'Buscando productos')}>
          <ul className={styles.list} aria-hidden="true">
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index} className={styles.item}>
                <Skeleton shape="box" photo className={styles.skeletonThumb} />
                <span className={styles.itemText}>
                  <Skeleton style={{ width: '80%' }} />
                  <span className={styles.itemSku}>
                    <Skeleton style={{ width: '35%' }} />
                  </span>
                </span>
                <span className={styles.itemPrice}>
                  <Skeleton style={{ width: '4.5em' }} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {status === 'error' && (
        <p className={styles.message}>
          No pudimos buscar en este momento.{' '}
          <Button variant="ghost" size="sm" onClick={props.onRetry}>
            Reintentar
          </Button>
        </p>
      )}

      {status === 'empty' && (
        <p className={styles.message}>
          Sin resultados para «{term}». Prueba con el SKU, la marca o menos palabras.
        </p>
      )}

      {status === 'ready' && !skeleton && (
        <>
          <ul className={styles.list}>
            {results.map((product) => (
              <li key={product.id}>
                <Link to={routes.product(product.id)} className={styles.item} onClick={onNavigate}>
                  <ProductThumb imageUrl={product.imageUrl} alt={product.name} size="mini" />
                  <span className={styles.itemText}>
                    <span className={styles.itemName}>{product.name}</span>
                    <span className={styles.itemSku}>SKU {product.sku}</span>
                  </span>
                  <span className={styles.itemPrice}>{formatColones(product.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ButtonLink
            to={props.allResultsHref}
            variant="secondary"
            className={styles.allResults}
            onClick={onNavigate}
          >
            Ver {total === 1 ? 'el resultado' : `los ${formatProductCount(total)}`}
          </ButtonLink>
        </>
      )}
    </div>
  );
}
