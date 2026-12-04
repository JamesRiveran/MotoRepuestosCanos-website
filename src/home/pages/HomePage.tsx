import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function HomePage() {
  return (
    <>
      <title>Inicio · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Inicio"
          description="Carrusel, beneficios, secciones destacadas y productos recién agregados. Se construye en la fase 5 del plan de desarrollo."
        />
      </div>
    </>
  );
}
