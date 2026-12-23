import { CloudOff, PackageX } from 'lucide-react';
import { Link } from 'react-router';
import { PRODUCT_PHOTO_TRANSITION, routes } from '@/shared/config';
import { Button, EmptyState } from '@/shared/ui';
import styles from './ProductStatus.module.css';

/** El producto no existe o el administrador lo ocultó (RN-18). */
export function ProductNotFound() {
  return (
    <EmptyState
      icon={<PackageX size={36} />}
      title="Este producto no está disponible"
      description="Puede que se haya retirado del catálogo o que el enlace no sea correcto."
      action={
        <Link to={routes.catalog} className={styles.link}>
          Ver productos
        </Link>
      }
    />
  );
}

/** Error al consultar: mensaje honesto y reintento (RNF-08). */
export function ProductError({ onRetry, retrying }: { onRetry: () => void; retrying: boolean }) {
  return (
    <EmptyState
      icon={<CloudOff size={36} />}
      title="No pudimos cargar el producto"
      description="Revisa tu conexión a internet e inténtalo de nuevo."
      action={
        <Button onClick={onRetry} loading={retrying}>
          Reintentar
        </Button>
      }
    />
  );
}

/** Esqueleto mientras carga la ficha. */
export function ProductSkeleton() {
  return (
    <div role="status" aria-label="Cargando producto" className={styles.skeleton}>
      <div className={styles.image} style={{ viewTransitionName: PRODUCT_PHOTO_TRANSITION }} />
      <div className={styles.lines}>
        <div className={styles.line} />
        <div className={styles.lineWide} />
        <div className={styles.line} />
      </div>
    </div>
  );
}
