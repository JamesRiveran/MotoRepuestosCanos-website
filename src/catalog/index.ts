export { CatalogPage } from './pages/CatalogPage';
export type { CatalogPageProps } from './pages/CatalogPage';
export { HeaderSearch } from './pages/HeaderSearch';
export type { HeaderSearchProps } from './pages/HeaderSearch';

// Piezas que reutilizan la ficha del producto y el carrito
export { ProductThumb } from './components/ProductThumb/ProductThumb';
export type { ProductThumbProps } from './components/ProductThumb/ProductThumb';
export { useCategoryTree } from './hooks';
export { catalogHref, findCategoryPath, type CatalogProduct, type CategoryNode } from './model';
export { getProductImageUrl } from './services';
