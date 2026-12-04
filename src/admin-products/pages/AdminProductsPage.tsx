import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function AdminProductsPage() {
  return (
    <>
      <title>Productos (administración) · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Productos (administración)"
          description="Mantenimiento de productos, existencias, imágenes y visibilidad. Se construye en la fase 7 del plan de desarrollo."
        />
      </div>
    </>
  );
}
