import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function ProductDetailPage() {
  return (
    <>
      <title>Detalle del producto · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Detalle del producto"
          description="Ficha del producto con consulta individual por WhatsApp. Se construye en la fase 3 del plan de desarrollo."
        />
      </div>
    </>
  );
}
