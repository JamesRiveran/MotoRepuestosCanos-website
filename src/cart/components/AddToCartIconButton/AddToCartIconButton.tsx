import { Plus } from 'lucide-react';
import { IconButton } from '@/shared/ui';

export type AddToCartIconButtonProps = {
  productName: string;
  onAdd: () => void;
};

/** Botón «+» de la tarjeta del catálogo: agrega una unidad. */
export function AddToCartIconButton({ productName, onAdd }: AddToCartIconButtonProps) {
  return (
    <IconButton
      label={`Agregar ${productName} al carrito`}
      icon={<Plus size={20} strokeWidth={2.4} />}
      variant="primary"
      onClick={onAdd}
    />
  );
}
