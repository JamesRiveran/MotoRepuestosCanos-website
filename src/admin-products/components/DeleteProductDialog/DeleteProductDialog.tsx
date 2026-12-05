import { formatColones } from '@/shared/format';
import { Button, Modal } from '@/shared/ui';
import type { AdminProduct } from '../../model';
import styles from './DeleteProductDialog.module.css';

export type DeleteProductDialogProps = {
  product: AdminProduct | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Confirmación para retirar un producto (RF-26). Ocultarlo es la alternativa reversible. */
export function DeleteProductDialog({
  product,
  deleting,
  onCancel,
  onConfirm,
}: DeleteProductDialogProps) {
  return (
    <Modal
      open={product !== null}
      onClose={onCancel}
      title="¿Eliminar este producto?"
      size="sm"
      dismissible={!deleting}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={deleting} data-autofocus>
            Cancelar
          </Button>
          <Button onClick={onConfirm} loading={deleting}>
            Sí, eliminar
          </Button>
        </>
      }
    >
      {product && (
        <>
          <p className={styles.product}>
            <strong>{product.name}</strong>
            <span>
              SKU {product.sku} · {formatColones(product.price)}
            </span>
          </p>
          <p>
            Se borra de la base de datos junto con su foto y deja de aparecer en el catálogo. No se
            puede deshacer. Si solo quieres que no se vea, ocúltalo con el interruptor «Publicado».
          </p>
        </>
      )}
    </Modal>
  );
}
