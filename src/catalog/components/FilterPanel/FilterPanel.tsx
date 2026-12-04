import type { CatalogFacets, CatalogFilters, CategoryNode, MultiFilterKey } from '../../model';
import { CategoryNav } from '../CategoryNav/CategoryNav';
import { FacetGroup } from '../FacetGroup/FacetGroup';
import styles from './FilterPanel.module.css';

export type FilterPanelProps = {
  tree: CategoryNode[];
  path: CategoryNode[];
  filters: CatalogFilters;
  facets: CatalogFacets;
  /** Talla y color solo aplican en Cascos (RF-41); el tipo es la subcategoría. */
  showSizeAndColor: boolean;
  onToggle: (key: MultiFilterKey, value: string) => void;
};

/** Filtros del catálogo (RF-47): categoría, marca o modelo y, en cascos, talla y color. */
export function FilterPanel({
  tree,
  path,
  filters,
  facets,
  showSizeAndColor,
  onToggle,
}: FilterPanelProps) {
  return (
    <div className={styles.panel}>
      <CategoryNav tree={tree} path={path} filters={filters} />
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
      <FacetGroup
        title="Marca o modelo"
        options={facets.tags}
        selected={filters.tags}
        onToggle={(value) => onToggle('tags', value)}
      />
    </div>
  );
}
