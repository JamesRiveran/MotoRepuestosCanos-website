import type { StockStatus } from './stock-status';

/** Producto tal como lo ve el público en el catálogo. Nunca incluye la cantidad exacta de stock. */
export type CatalogProduct = {
  id: string;
  sku: string;
  name: string;
  /** Precio final en colones (ya incluye el impuesto que corresponda). */
  price: number;
  /** URL pública de la foto, o null para mostrar la imagen genérica (RN-02). */
  imageUrl: string | null;
  stockStatus: StockStatus;
  size: string | null;
  colors: string[];
  createdAt: string;
};

export type CatalogPage = {
  items: CatalogProduct[];
  total: number;
};

/** Valores disponibles para los filtros dentro de una categoría. */
export type CatalogFacets = {
  sizes: string[];
  colors: string[];
  /** Marcas o modelos más usados, del más al menos frecuente. */
  tags: string[];
};
