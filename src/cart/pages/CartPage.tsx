import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { routes } from '@/shared/config';
import { CartEmpty } from '../components/CartEmpty/CartEmpty';
import { CartHero } from '../components/CartHero/CartHero';
import { CartLineItem } from '../components/CartLineItem/CartLineItem';
import { CartSummary } from '../components/CartSummary/CartSummary';
import { useCartPage } from '../hooks';
import styles from './CartPage.module.css';

export type CartPageProps = {
  /** Botón de consulta por WhatsApp. Lo pone la app (módulo quote) para no acoplar el carrito a la consulta. */
  quoteAction?: ReactNode;
};

/** /carrito: revisar y ajustar la selección antes de consultar (RF-12 a RF-16). */
export function CartPage({ quoteAction }: CartPageProps) {
  const { lines, isEmpty, total, countLabel, actions } = useCartPage();

  return (
    <>
      <title>Carrito de cotización · Motorepuestos Canos</title>
      <CartHero />
      <div className={`container ${styles.body}`}>
        {isEmpty ? (
          <CartEmpty />
        ) : (
          <div className={styles.layout}>
            <ul className={styles.lines} aria-label="Productos en el carrito">
              {lines.map((line) => (
                <li key={line.productId}>
                  <CartLineItem
                    line={line}
                    onQuantityChange={(quantity) => actions.setQuantity(line.productId, quantity)}
                    onRemove={() => actions.remove(line.productId)}
                  />
                </li>
              ))}
            </ul>
            <div className={styles.aside}>
              <CartSummary countLabel={countLabel} total={total}>
                {quoteAction}
                <Link to={routes.catalog} className={styles.secondary}>
                  Seguir explorando
                </Link>
              </CartSummary>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
