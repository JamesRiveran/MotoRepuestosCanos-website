import type { AdminProduct } from '../model';

/** Fila de `admin_products()` con las relaciones incluidas. */
export type AdminProductRow = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  price: number | string;
  stock: number | string | null;
  is_active: boolean;
  image_path: string | null;
  size: string | null;
  colors: string[] | null;
  updated_at: string;
  product_categories: { categories: { id: string; slug: string; name: string } | null }[] | null;
  product_tags: { tags: { name: string } | null }[] | null;
};

export function toAdminProduct(row: AdminProductRow): AdminProduct {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    stock: row.stock === null ? null : Number(row.stock),
    isActive: row.is_active,
    imagePath: row.image_path,
    size: row.size,
    colors: row.colors ?? [],
    updatedAt: row.updated_at,
    categories: (row.product_categories ?? []).flatMap((pc) =>
      pc.categories ? [pc.categories] : [],
    ),
    tags: (row.product_tags ?? []).flatMap((pt) => (pt.tags ? [pt.tags.name] : [])),
  };
}
