import { Plus, SearchX } from 'lucide-react';
import { useState } from 'react';
import { usePanelAccess } from '@/admin-auth';
import { getProductImageUrl } from '@/catalog';
import { routes } from '@/shared/config';
import { Button, ButtonLink, EmptyState, Spinner } from '@/shared/ui';
import { BulkBar } from '../components/BulkBar/BulkBar';
import { BulkConfirmDialog } from '../components/BulkConfirmDialog/BulkConfirmDialog';
import { DeleteProductDialog } from '../components/DeleteProductDialog/DeleteProductDialog';
import { DuplicateSkuAlert } from '../components/DuplicateSkuAlert/DuplicateSkuAlert';
import { ListPagination } from '../components/ListPagination/ListPagination';
import { ListToolbar } from '../components/ListToolbar/ListToolbar';
import { ProductsTable } from '../components/ProductsTable/ProductsTable';
import { StatCards } from '../components/StatCards/StatCards';
import { useDeleteProduct, useProductsList } from '../hooks';
import {
  ADMIN_PAGE_SIZE,
  adminErrorMessage,
  DEFAULT_LIST_PARAMS,
  hasActiveFilters,
  type AdminProduct,
} from '../model';
import styles from './AdminProductsPage.module.css';

/** /admin: listado del inventario con filtros, visibilidad y acciones (RF-23, RF-36, RF-38). */
export function AdminProductsPage() {
  const access = usePanelAccess();
  const can = {
    edit: access.modules.has('productos.editar'),
    stock: access.modules.has('existencias.ver'),
    publish: access.modules.has('productos.publicar'),
    delete: access.modules.has('productos.eliminar'),
  };
  const state = useProductsList();
  const remove = useDeleteProduct();
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);
  const [bulkAll, setBulkAll] = useState<boolean | null>(null);
  const { params, list } = state;
  const page = list.data;
  const filtered = hasActiveFilters(params);

  return (
    <>
      <title>Productos (administración) · Motorepuestos Canos</title>
      <div className={`container ${styles.page}`}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Productos</h1>
            <p className={styles.lead}>Lo que cambies aquí se ve en el catálogo al instante.</p>
          </div>
          {can.edit && (
            <ButtonLink
              to={routes.adminNewProduct}
              size="lg"
              leftIcon={<Plus size={18} aria-hidden="true" />}
            >
              Nuevo producto
            </ButtonLink>
          )}
        </header>

        <StatCards counters={state.counters.data} showStock={can.stock} />
        <DuplicateSkuAlert
          duplicates={state.duplicates.data ?? []}
          onShow={(sku) => state.changeFilters({ ...DEFAULT_LIST_PARAMS, q: sku })}
        />
        <ListToolbar
          params={params}
          categories={state.categories.options}
          onChange={state.changeFilters}
          showStock={can.stock}
        />
        {can.publish && (
          <BulkBar
            selectedCount={state.selected.size}
            filteredTotal={page?.total ?? 0}
            filtered={filtered}
            busy={state.bulkBusy}
            onSelected={state.setSelectedVisibility}
            onAllFiltered={setBulkAll}
            onClear={state.clearSelection}
          />
        )}

        {list.isError ? (
          <EmptyState
            title="No se pudieron cargar los productos"
            description={adminErrorMessage(list.error)}
            action={<Button onClick={() => list.refetch()}>Reintentar</Button>}
          />
        ) : !page ? (
          <div className={styles.loading}>
            <Spinner size="lg" label="Cargando productos" />
          </div>
        ) : page.items.length === 0 ? (
          <EmptyState
            icon={<SearchX size={32} />}
            title={filtered ? 'Ningún producto cumple los filtros' : 'Todavía no hay productos'}
            action={
              filtered && (
                <Button
                  variant="secondary"
                  onClick={() => state.changeFilters(DEFAULT_LIST_PARAMS)}
                >
                  Quitar filtros
                </Button>
              )
            }
          />
        ) : (
          <div aria-busy={list.isFetching} className={styles.results}>
            <ProductsTable
              products={page.items}
              imageUrl={getProductImageUrl}
              editHref={routes.adminProduct}
              selectedIds={state.selected}
              onSelect={state.select}
              onToggleVisibility={state.toggleOne}
              onDelete={setToDelete}
              busyIds={state.busyIds}
              permissions={can}
            />
            <ListPagination
              page={params.page}
              pageSize={ADMIN_PAGE_SIZE}
              total={page.total}
              onPage={state.goToPage}
            />
          </div>
        )}
      </div>

      <BulkConfirmDialog
        isActive={bulkAll}
        total={page?.total ?? 0}
        busy={state.bulkBusy}
        onCancel={() => setBulkAll(null)}
        onConfirm={() =>
          bulkAll !== null && state.setFilteredVisibility(bulkAll, () => setBulkAll(null))
        }
      />
      <DeleteProductDialog
        product={toDelete}
        deleting={remove.isPending}
        onCancel={() => setToDelete(null)}
        onConfirm={() =>
          toDelete && remove.mutate(toDelete, { onSettled: () => setToDelete(null) })
        }
      />
    </>
  );
}
