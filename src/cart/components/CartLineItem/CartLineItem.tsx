import { Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { ProductThumb } from '@/catalog';
import { routes } from '@/shared/config';
import { customerTaxNote, formatColones } from '@/shared/format';
import { IconButton } from '@/shared/ui';
import { subtotal, type CartLine } from '../../model';
import { QuantityStepper } from '../QuantityStepper/QuantityStepper';
import styles from './CartLineItem.module.css';

export type CartLineItemProps = {
  line: CartLine;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
};

/** Línea del carrito: producto, precio unitario, cantidad editable y subtotal (RF-12 a RF-14). */
export function CartLineItem({ line, onQuantityChange, onRemove }: CartLineItemProps) {
  // v2.21: los exentos no llevan nota de IVA (ni el « · » que la separa)
  const taxNote = customerTaxNote(line.taxRate);
  return (
    <article className={styles.line}>
      <ProductThumb imageUrl={line.imageUrl} alt={line.name} size="mini" className={styles.thumb} />
      <div className={styles.info}>
        <h2 className={styles.name}>
          <Link to={routes.product(line.productId)} className={styles.nameLink}>
            {line.name}
          </Link>
        </h2>
        <p className={styles.meta}>
          SKU {line.sku} · {formatColones(line.price)} c/u{taxNote && ` · ${taxNote}`}
        </p>
        <QuantityStepper
          value={line.quantity}
          onChange={onQuantityChange}
          label={`Cantidad de ${line.name}`}
          className={styles.stepper}
        />
      </div>
      <div className={styles.side}>
        <IconButton
          label={`Quitar ${line.name} del carrito`}
          icon={<Trash2 size={18} />}
          size="sm"
          onClick={onRemove}
        />
        <p className={styles.subtotal}>
          <span className="visually-hidden">Subtotal: </span>
          {formatColones(subtotal(line))}
        </p>
      </div>
    </article>
  );
}
