import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function ContactPage() {
  return (
    <>
      <title>Contacto · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Contacto"
          description="WhatsApp, ubicación y horario del local. Se construye en la fase 5 del plan de desarrollo."
        />
      </div>
    </>
  );
}
