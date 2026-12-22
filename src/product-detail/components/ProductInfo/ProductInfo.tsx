import { Link } from 'react-router';
import { catalogHref, type CategoryNode } from '@/catalog';
import { customerTaxNote, formatColones } from '@/shared/format';
import type { ProductDetail } from '../../model';
import styles from './ProductInfo.module.css';

export type ProductInfoProps = {
  product: ProductDetail;
  description: string | null;
  /** Categoría principal (la más específica), para el antetítulo. */
  category: CategoryNode | undefined;
  /** Las categorías aún cargan: se reserva la línea del antetítulo (sin saltos al llegar). */
  categoryPending?: boolean;
  otherCategories: CategoryNode[];
};

/** Datos del producto (RF-02): nombre, SKU, precio final, descripción, categorías y etiquetas. */
export function ProductInfo({
  product,
  description,
  category,
  categoryPending = false,
  otherCategories,
}: ProductInfoProps) {
  // v2.21: «IVA incluido» en los que lo llevan; los exentos, sin nota
  const taxNote = customerTaxNote(product.taxRate);
  return (
    <div className={styles.info}>
      {category ? (
        <Link to={catalogHref({ cat: category.slug })} className={styles.eyebrow}>
          {category.name}
        </Link>
      ) : (
        categoryPending && (
          <span className={styles.eyebrow} data-testid="eyebrow-placeholder" aria-hidden="true">
            {'\u00a0'}
          </span>
        )
      )}
      <h1 className={styles.name}>{product.name}</h1>
      <p className={styles.sku}>SKU {product.sku}</p>
      <p className={styles.priceRow}>
        <span className={styles.price}>{formatColones(product.price)}</span>
        {taxNote && <span className={styles.tax}>{taxNote}</span>}
      </p>
      {description && <p className={styles.description}>{description}</p>}

      {(product.size || product.colors.length > 0) && (
        <dl className={styles.attributes}>
          {product.size && (
            <div>
              <dt>Talla</dt>
              <dd>{product.size}</dd>
            </div>
          )}
          {product.colors.length > 0 && (
            <div>
              <dt>{product.colors.length === 1 ? 'Color' : 'Colores'}</dt>
              <dd>{product.colors.join(', ')}</dd>
            </div>
          )}
        </dl>
      )}

      {product.tags.length > 0 && (
        <ul className={styles.chips} aria-label="Etiquetas">
          {product.tags.map((tag) => (
            <li key={tag}>
              <Link to={catalogHref({ tags: [tag] })} className={styles.chip}>
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {otherCategories.length > 0 && (
        <p className={styles.alsoIn}>
          También en:{' '}
          {otherCategories.map((node, index) => (
            <span key={node.slug}>
              {index > 0 && ', '}
              <Link to={catalogHref({ cat: node.slug })}>{node.name}</Link>
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
