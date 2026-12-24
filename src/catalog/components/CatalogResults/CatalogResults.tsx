import type { ReactNode } from 'react';
import { useSkeletonVisibility } from '@/shared/ui';
import type { CatalogProduct } from '../../model';
import { CatalogError } from '../CatalogStatus/CatalogStatus';
import { Pagination } from '../Pagination/Pagination';
import { ProductGrid, ProductGridSkeleton } from '../ProductGrid/ProductGrid';

export type CatalogResultsProps = {
  products: CatalogProduct[] | undefined;
  isLoading: boolean;
  isError: boolean;
  /** Llega una nueva página o filtro mientras se ven los resultados anteriores. */
  isUpdating: boolean;
  onRetry: () => void;
  /** Estado «sin resultados» (RF-10). */
  empty: ReactNode;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  renderActions?: (product: CatalogProduct) => ReactNode;
};

/** Estados del listado: cargando, error con reintento, sin resultados y rejilla con paginación. */
export function CatalogResults({
  products,
  isLoading,
  isError,
  isUpdating,
  onRetry,
  empty,
  page,
  pageCount,
  onPageChange,
  renderActions,
}: CatalogResultsProps) {
  const skeleton = useSkeletonVisibility(isLoading);
  if (skeleton) return <ProductGridSkeleton state={skeleton} />;
  if (isError && !products) return <CatalogError onRetry={onRetry} retrying={isUpdating} />;
  if (!products || products.length === 0) return <>{empty}</>;

  return (
    <>
      <ProductGrid products={products} updating={isUpdating} renderActions={renderActions} />
      <Pagination page={page} pageCount={pageCount} onChange={onPageChange} />
    </>
  );
}
