import { QuantityStepper } from '@/cart';
import { Button } from '@/shared/ui';
import styles from './ProductPurchase.module.css';

export type ProductPurchaseProps = {
  productName: string;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onAdd: () => void;
};

/** Cantidad y «Agregar al carrito» (RF-11). La consulta individual por WhatsApp llega en la fase 4. */
export function ProductPurchase({
  productName,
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
        />
        <Button size="lg" className={styles.add} onClick={onAdd}>
          Agregar al carrito
        </Button>
      </div>
      <p className={styles.note}>
        La disponibilidad la confirma un vendedor por WhatsApp. La aplicación indicada por el
        proveedor no garantiza compatibilidad con tu moto.
      </p>
    </div>
  );
}
