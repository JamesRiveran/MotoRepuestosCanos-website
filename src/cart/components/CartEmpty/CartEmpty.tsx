import { ShoppingCart } from 'lucide-react';
import { routes } from '@/shared/config';
import { ButtonLink } from '@/shared/ui';
import styles from './CartEmpty.module.css';

/** Carrito vacío: no se puede consultar nada (RF-18); invita a explorar. */
export function CartEmpty() {
  return (
    <section className={styles.empty}>
      <span className={styles.icon} aria-hidden="true">
        <ShoppingCart size={30} />
      </span>
      <h2 className={styles.title}>Tu carrito está vacío</h2>
      <p className={styles.text}>
        Agrega los repuestos que necesitas y envíanos la lista completa en un solo mensaje.
      </p>
      <ButtonLink to={routes.catalog} size="lg" className={styles.cta}>
        Explorar productos
      </ButtonLink>
    </section>
  );
}
