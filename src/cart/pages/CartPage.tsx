import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function CartPage() {
  return (
    <>
      <title>Carrito de cotización · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Carrito de cotización"
          description="Productos seleccionados, cantidades y total estimado. Se construye en la fase 3 del plan de desarrollo."
        />
      </div>
    </>
  );
}
