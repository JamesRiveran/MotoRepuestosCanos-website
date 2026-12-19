import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { routes } from '@/shared/config';
import { TAX_TEXTS, formatColones, isTaxExempt } from '@/shared/format';
import type { CatalogProduct } from '../../model';
import { ProductThumb } from '../ProductThumb/ProductThumb';
import styles from './ProductCard.module.css';

export type ProductCardProps = {
  product: CatalogProduct;
  /** Acciones de la tarjeta (botón «Agregar» del carrito, fase 3; consulta por WhatsApp, fase 4). */
  actions?: ReactNode;
};

export function ProductCard({ product, actions }: ProductCardProps) {
  const href = routes.product(product.id);
  return (
    <article className={styles.card}>
      {/* La imagen repite el enlace del nombre: se oculta al teclado y a lectores de pantalla */}
      <Link to={href} tabIndex={-1} aria-hidden="true" className={styles.media}>
        <ProductThumb imageUrl={product.imageUrl} alt={product.name} />
      </Link>
      <div className={styles.body}>
        <h3 className={styles.name}>
          <Link to={href} className={styles.nameLink}>
            {product.name}
          </Link>
        </h3>
        <p className={styles.sku}>SKU {product.sku}</p>
        <div className={styles.footer}>
          <div className={styles.priceBlock}>
            <p className={styles.price}>{formatColones(product.price)}</p>
            {/* v2.15: en la tarjeta solo se indica cuando es exento; los demás, solo el precio */}
            {isTaxExempt(product.taxRate) && <p className={styles.tax}>{TAX_TEXTS.exempt}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </div>
    </article>
  );
}
