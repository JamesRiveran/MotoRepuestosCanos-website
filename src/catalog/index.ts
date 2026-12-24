export { CatalogPage } from './pages/CatalogPage';
export type { CatalogPageProps } from './pages/CatalogPage';
export { HeaderSearch } from './pages/HeaderSearch';
export type { HeaderSearchProps } from './pages/HeaderSearch';
export { CatalogSectionLinks } from './pages/CatalogSectionLinks';

// Piezas que reutilizan la ficha del producto, el carrito y el inicio
export { ProductCard } from './components/ProductCard/ProductCard';
export { ProductCardSkeleton } from './components/ProductCard/ProductCardSkeleton';
export type { ProductCardProps } from './components/ProductCard/ProductCard';
export { ProductThumb } from './components/ProductThumb/ProductThumb';
export type { ProductThumbProps } from './components/ProductThumb/ProductThumb';
export { useCategoryTree, useRecentProducts } from './hooks';
export {
  catalogHref,
  findCategoryPath,
  HELMETS_SLUG,
  type CatalogProduct,
  type CategoryNode,
} from './model';
export { getProductImageUrl } from './services';
