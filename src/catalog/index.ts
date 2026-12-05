export { CatalogPage } from './pages/CatalogPage';
export type { CatalogPageProps } from './pages/CatalogPage';
export { HeaderSearch } from './pages/HeaderSearch';
export type { HeaderSearchProps } from './pages/HeaderSearch';

// Piezas que reutilizan la ficha del producto y el carrito
export { ProductThumb } from './components/ProductThumb/ProductThumb';
export type { ProductThumbProps } from './components/ProductThumb/ProductThumb';
export { StockNotice } from './components/StockNotice/StockNotice';
export { useCategoryTree } from './hooks';
export {
  catalogHref,
  findCategoryPath,
  parseStockStatus,
  stockWarning,
  type CatalogProduct,
  type CategoryNode,
  type StockStatus,
} from './model';
export { getProductImageUrl } from './services';
