import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { PRODUCT_PHOTO_TRANSITION, routes } from '@/shared/config';
import { formatColones } from '@/shared/format';
import type { CatalogProduct } from '../../model';
// Directo al archivo: el índice de hooks/ arrastra los services del catálogo
import { useProductTransition } from '../../hooks/useProductTransition';
import { ProductThumb } from '../ProductThumb/ProductThumb';
import styles from './ProductCard.module.css';

export type ProductCardProps = {
  product: CatalogProduct;
  /** Acciones de la tarjeta (botón «Agregar» del carrito, fase 3; consulta por WhatsApp, fase 4). */
  actions?: ReactNode;
};

export function ProductCard({ product, actions }: ProductCardProps) {
  const href = routes.product(product.id);
  // Solo la tarjeta en la que se tocó lleva el nombre, y solo mientras dura la transición (fase 5)
  const { opening, onClick } = useProductTransition(href);
  return (
    <article className={styles.card}>
      {/* La imagen repite el enlace del nombre: se oculta al teclado y a lectores de pantalla */}
      <Link to={href} onClick={onClick} tabIndex={-1} aria-hidden="true" className={styles.media}>
        <ProductThumb
          imageUrl={product.imageUrl}
          alt={product.name}
          className={styles.photo}
          transitionName={opening ? PRODUCT_PHOTO_TRANSITION : undefined}
        />
      </Link>
      <div className={styles.body}>
        <h3 className={styles.name}>
          <Link to={href} onClick={onClick} className={styles.nameLink}>
            {product.name}
          </Link>
        </h3>
        <p className={styles.sku}>SKU {product.sku}</p>
        <div className={styles.footer}>
          <div className={styles.priceBlock}>
            <p className={styles.price}>{formatColones(product.price)}</p>
            {/* v2.21: la tarjeta muestra solo el precio final, sin nota de IVA (ni «Exento») */}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </div>
    </article>
  );
}
