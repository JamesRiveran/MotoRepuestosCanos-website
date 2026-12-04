import { CloudOff, MessageCircle, SearchX } from 'lucide-react';
import { Button, EmptyState } from '@/shared/ui';
import styles from './CatalogStatus.module.css';

export type NoResultsProps = {
  q: string;
  /** Hay filtros que se pueden limpiar. */
  canClear: boolean;
  onClear: () => void;
  /** Enlace general a WhatsApp del negocio. */
  whatsappHref: string;
};

/** Sin coincidencias: se informa y se ofrece seguir buscando (RF-10). */
export function NoResults({ q, canClear, onClear, whatsappHref }: NoResultsProps) {
  return (
    <EmptyState
      className={styles.box}
      icon={<SearchX size={36} />}
      title={q ? `Sin resultados para «${q}»` : 'No hay productos con estos filtros'}
      description={
        <>
          Prueba con el SKU, la marca o menos palabras, o explora otra categoría. Si no lo
          encuentras, pregúntanos: podemos tener más repuestos en el local.
        </>
      }
      action={
        <div className={styles.actions}>
          {canClear && (
            <Button variant="secondary" onClick={onClear}>
              Limpiar filtros
            </Button>
          )}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.whatsapp}
          >
            <MessageCircle size={18} aria-hidden="true" />
            Preguntar por WhatsApp
          </a>
        </div>
      }
    />
  );
}

/** Error al consultar: mensaje honesto y reintento (RNF-08). */
export function CatalogError({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <EmptyState
      className={styles.box}
      icon={<CloudOff size={36} />}
      title="No pudimos cargar los productos"
      description="Revisa tu conexión a internet e inténtalo de nuevo."
      action={
        <Button onClick={onRetry} loading={retrying}>
          Reintentar
        </Button>
      }
    />
  );
}
