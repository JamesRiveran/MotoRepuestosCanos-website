import { QuantityStepper } from '@/cart';
import { ProductQuote } from '@/quote';
import { ShoppingCart } from 'lucide-react';
import { Button } from '@/shared/ui';
import styles from './ProductPurchase.module.css';

export type ProductPurchaseProps = {
  productName: string;
  sku: string;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onAdd: () => void;
};

/** Cantidad, «Agregar al carrito» (RF-11) y consulta individual por WhatsApp (RF-17). */
export function ProductPurchase({
  productName,
  sku,
  quantity,
  onQuantityChange,
  onAdd,
}: ProductPurchaseProps) {
  return (
    <div className={styles.purchase}>
      <div className={styles.row}>
        <QuantityStepper
          value={quantity}
          onChange={onQuantityChange}
          label={`Cantidad de ${productName}`}
          size="lg"
          className={styles.quantity}
        />
        <Button
          size="lg"
          className={styles.add}
          leftIcon={<ShoppingCart size={24} aria-hidden="true" />}
          onClick={onAdd}
        >
          Agregar al carrito
        </Button>
      </div>
      <div className={styles.quote}>
        <ProductQuote product={{ name: productName, sku }} />
      </div>
      <p className={styles.note}>
        La disponibilidad la confirma un vendedor por WhatsApp. La aplicación indicada por el
        proveedor no garantiza compatibilidad con tu moto.
      </p>
    </div>
  );
}
