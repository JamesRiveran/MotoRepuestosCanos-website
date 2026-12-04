import { Construction } from 'lucide-react';
import { EmptyState } from '@/shared/ui';

export function AdminLoginPage() {
  return (
    <>
      <title>Ingreso de administradores · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<Construction size={32} />}
          title="Ingreso de administradores"
          description="Inicio de sesión con correo y contraseña. Se construye en la fase 6 del plan de desarrollo."
        />
      </div>
    </>
  );
}
