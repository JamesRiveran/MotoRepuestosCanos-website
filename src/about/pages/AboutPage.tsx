import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function AboutPage() {
  return (
    <>
      <title>Quiénes somos · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Quiénes somos"
          description="Historia y valores del negocio. Se construye en la fase 5 del plan de desarrollo."
        />
      </div>
    </>
  );
}
