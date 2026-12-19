/** Producto tal como lo ve el público en el catálogo. Sin nada de stock: no se muestra al cliente de ninguna forma. */
export type CatalogProduct = {
  id: string;
  sku: string;
  name: string;
  /** Precio final en colones; lo calcula la base con la tarifa del producto (v2.15). */
  price: number;
  /** Tarifa de IVA en % (0 = exento). Solo para la indicación: el sitio nunca calcula IVA. */
  taxRate: number;
  /** URL pública de la foto, o null para mostrar la imagen genérica (RN-02). */
  imageUrl: string | null;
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
