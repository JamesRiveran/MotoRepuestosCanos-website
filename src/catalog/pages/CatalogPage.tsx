import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function CatalogPage() {
  return (
    <>
      <title>Productos · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Productos"
          description="Catálogo con búsqueda, secciones, filtros y orden. Se construye en la fase 2 del plan de desarrollo."
        />
      </div>
    </>
  );
}
