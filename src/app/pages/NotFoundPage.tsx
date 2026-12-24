import { SearchX } from 'lucide-react';
import { routes } from '@/shared/config';
import { ButtonLink, EmptyState } from '@/shared/ui';

export function NotFoundPage() {
  return (
    <>
      <title>Página no encontrada · Motorepuestos Canos</title>
      <div className="container">
        <EmptyState
          icon={<SearchX size={32} />}
          title="No encontramos esta página"
          description="Puede que el enlace haya cambiado. Busca el repuesto que necesitas en el catálogo."
          action={<ButtonLink to={routes.catalog}>Ir a productos</ButtonLink>}
        />
      </div>
    </>
  );
}
