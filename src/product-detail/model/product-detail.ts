/** Ficha pública de un producto (RF-02). Sin nada de stock: no se muestra al cliente. */
export type ProductDetail = {
  id: string;
  sku: string;
  name: string;
  /** Precio final en colones; lo calcula la base con la tarifa del producto (v2.15). */
  price: number;
  /** Tarifa de IVA en % (0 = exento). Solo para la indicación: el sitio nunca calcula IVA. */
  taxRate: number;
  /** Solo la escribe el administrador (RN-17); null si no la ha registrado. */
  description: string | null;
  imageUrl: string | null;
  /** Talla y colores: solo los usan los cascos (RF-41, v2.1). */
  size: string | null;
  colors: string[];
  /** Slugs de las categorías del producto (RN-04: puede tener varias). */
  categorySlugs: string[];
  /** Etiquetas (marcas, modelos), en orden alfabético. */
  tags: string[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Los productos se identifican por id (uuid), nunca por SKU. Un id mal formado no se consulta. */
export function isProductId(value: string | undefined): value is string {
  return value !== undefined && UUID.test(value);
}

/** Descripción para mostrar: sin espacios sobrantes; vacía cuenta como no registrada. */
export function displayDescription(description: string | null): string | null {
  const trimmed = description?.trim();
  return trimmed ? trimmed : null;
}
