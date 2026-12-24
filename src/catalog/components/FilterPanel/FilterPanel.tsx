import type { CatalogFacets, CatalogFilters, CategoryNode, MultiFilterKey } from '../../model';
import { CategoryNav } from '../CategoryNav/CategoryNav';
import type { SkeletonState } from '@/shared/ui';
import { FacetGroup } from '../FacetGroup/FacetGroup';
import { FacetGroupSkeleton } from '../FacetGroup/FacetGroupSkeleton';
import { TagFacet } from '../TagFacet/TagFacet';
import styles from './FilterPanel.module.css';

export type FilterPanelProps = {
  tree: CategoryNode[];
  path: CategoryNode[];
  filters: CatalogFilters;
  facets: CatalogFacets;
  /** Talla y color solo aplican en Cascos (RF-41); el tipo es la subcategoría. */
  showSizeAndColor: boolean;
  onToggle: (key: MultiFilterKey, value: string) => void;
  /** Estados de carga del árbol y de los valores de los filtros (v2.24). */
  loading?: { tree: SkeletonState; facets: SkeletonState };
};

/**
 * Filtros del catálogo (RF-47): categoría, marca o modelo (con campo para buscar, v2.16) y, en
 * cascos, talla y color.
 */
export function FilterPanel({
  tree,
  path,
  filters,
  facets,
  showSizeAndColor,
  onToggle,
  loading = { tree: null, facets: null },
}: FilterPanelProps) {
  return (
    <div className={styles.panel}>
      <CategoryNav tree={tree} path={path} filters={filters} loading={loading.tree} />
      {loading.facets ? (
        <FacetGroupSkeleton title="Marca o modelo" state={loading.facets} />
      ) : (
        <>
          {showSizeAndColor && (
            <>
              <FacetGroup
                title="Talla"
                options={facets.sizes}
                selected={filters.sizes}
                onToggle={(value) => onToggle('sizes', value)}
              />
              <FacetGroup
                title="Color"
                options={facets.colors}
                selected={filters.colors}
                onToggle={(value) => onToggle('colors', value)}
              />
            </>
          )}
          <TagFacet
            tags={facets.tags}
            selected={filters.tags}
            inSection={path.length > 0}
            onToggle={(value) => onToggle('tags', value)}
          />
        </>
      )}
    </div>
  );
}
