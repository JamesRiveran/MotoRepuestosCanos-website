import { SlidersHorizontal } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { whatsappUrl } from '@/shared/config';
import { Button, Drawer } from '@/shared/ui';
import { ActiveFilters } from '../components/ActiveFilters/ActiveFilters';
import { CatalogHero } from '../components/CatalogHero/CatalogHero';
import { CatalogResults } from '../components/CatalogResults/CatalogResults';
import { CatalogSearchBox } from '../components/CatalogSearchBox/CatalogSearchBox';
import { NoResults } from '../components/CatalogStatus/CatalogStatus';
import { FilterPanel } from '../components/FilterPanel/FilterPanel';
import { SortSelect } from '../components/SortSelect/SortSelect';
import { useCatalogPage } from '../hooks';
import type { CatalogProduct } from '../model';
import styles from './CatalogPage.module.css';

export type CatalogPageProps = {
  /** Acciones de cada tarjeta. Las pone la app (botón «Agregar» del carrito) para no acoplar el catálogo al carrito. */
  renderProductActions?: (product: CatalogProduct) => ReactNode;
};

/** /productos: catálogo con búsqueda, secciones, filtros, orden y paginación (fase 2). */
export function CatalogPage({ renderProductActions }: CatalogPageProps) {
  const page = useCatalogPage();
  const { filters, search, actions } = page;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const goToPage = (next: number) => {
    actions.goToPage(next);
    resultsRef.current?.scrollIntoView({ block: 'start' });
  };

  const filterPanel = (
    <FilterPanel
      tree={page.tree}
      path={page.path}
      filters={filters}
      facets={page.facets}
      showSizeAndColor={page.showSizeAndColor}
      onToggle={actions.toggle}
      loading={page.loading}
    />
  );

  return (
    <>
      <title>{`${page.heading} · Motorepuestos Canos`}</title>
      <CatalogHero
        title={page.heading}
        path={page.path}
        countLabel={page.countLabel}
        countLoading={page.loading.count}
      />

      <div className={`container ${styles.layout}`}>
        <aside className={styles.sidebar} aria-label="Filtros">
          {filterPanel}
        </aside>

        <div ref={resultsRef} className={styles.results}>
          <div className={styles.toolbar}>
            <CatalogSearchBox value={filters.q} onSearch={actions.search} />
            <Button
              variant="secondary"
              className={styles.filtersButton}
              leftIcon={<SlidersHorizontal size={18} aria-hidden="true" />}
              aria-haspopup="dialog"
              onClick={() => setFiltersOpen(true)}
            >
              Filtros{page.chips.length > 0 ? ` (${page.chips.length})` : ''}
            </Button>
            <SortSelect value={filters.sort} onChange={actions.sort} className={styles.sort} />
          </div>

          <ActiveFilters chips={page.chips} onChange={actions.setFilters} onClear={actions.clear} />

          <CatalogResults
            products={search.data?.items}
            isLoading={search.isPending}
            isError={search.isError}
            isUpdating={search.isFetching && !search.isPending}
            onRetry={actions.retry}
            page={filters.page}
            pageCount={page.pageCount}
            onPageChange={goToPage}
            renderActions={renderProductActions}
            empty={
              <NoResults
                q={filters.q}
                canClear={page.canClear}
                onClear={actions.clear}
                whatsappHref={whatsappUrl()}
              />
            }
          />
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filtros"
        side="bottom"
        accent
        closeOnBack
        footer={
          <Button fullWidth onClick={() => setFiltersOpen(false)}>
            {page.countLabel ? `Ver ${page.countLabel}` : 'Ver productos'}
          </Button>
        }
      >
        {filterPanel}
      </Drawer>
    </>
  );
}
