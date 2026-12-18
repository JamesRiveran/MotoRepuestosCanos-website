import { z } from 'zod';
import type { AdminProduct } from './admin-product';
import { parseDecimal } from './decimal';

export const PRICE_DECIMALS = 2;
export const STOCK_DECIMALS = 3;
const STOCK_LIMIT = 999_999_999;

/** Campos del formulario de producto (los números se escriben como texto). */
export const productFormSchema = z.object({
  sku: z.string().trim().min(1, 'Escribe el SKU.').max(60, 'Usa como máximo 60 caracteres.'),
  name: z.string().trim().min(1, 'Escribe el nombre.').max(200, 'Usa como máximo 200 caracteres.'),
  description: z.string().max(4000, 'Usa como máximo 4000 caracteres.'),
  price: z
    .string()
    .trim()
    .min(1, 'Escribe el precio.')
    .refine((v) => parseDecimal(v, PRICE_DECIMALS) !== null, 'Escribe un número, por ejemplo 2475.')
    .refine((v) => (parseDecimal(v, PRICE_DECIMALS) ?? 0) > 0, 'El precio debe ser mayor que ₡0.'),
  stock: z
    .string()
    .trim()
    .min(1, 'Escribe el stock (puede ser 0, decimal o negativo).')
    .refine(
      (v) => parseDecimal(v, STOCK_DECIMALS) !== null,
      'Escribe un número, por ejemplo 12, 1,5 o -2 (hasta 3 decimales).',
    )
    .refine(
      (v) => Math.abs(parseDecimal(v, STOCK_DECIMALS) ?? 0) <= STOCK_LIMIT,
      'El número es muy grande.',
    ),
  isActive: z.boolean(),
  categoryIds: z.array(z.string()).min(1, 'Elige al menos una categoría.'),
  tags: z.array(z.string()),
  size: z.string().max(20, 'Usa como máximo 20 caracteres.'),
  colors: z.array(z.string()),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  sku: '',
  name: '',
  description: '',
  price: '',
  stock: '0',
  isActive: false,
  categoryIds: [],
  tags: [],
  size: '',
  colors: [],
};

const toInputNumber = (n: number) => String(n).replace('.', ',');

export function toFormValues(product: AdminProduct): ProductFormValues {
  return {
    sku: product.sku,
    name: product.name,
    description: product.description ?? '',
    price: toInputNumber(product.price),
    // Sin «Ver existencias» el campo no se muestra y la base conserva el valor (D1)
    stock: product.stock === null ? '0' : toInputNumber(product.stock),
    isActive: product.isActive,
    categoryIds: product.categories.map((c) => c.id),
    tags: product.tags,
    size: product.size ?? '',
    colors: product.colors,
  };
}

/** Datos listos para guardar. Talla y colores solo se guardan si el producto está en Cascos. */
export type ProductSaveInput = {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  isActive: boolean;
  size: string | null;
  colors: string[];
  imagePath: string | null;
  categoryIds: string[];
  tags: string[];
};

export function toSaveInput(
  id: string,
  values: ProductFormValues,
  options: { isHelmet: boolean; imagePath: string | null },
): ProductSaveInput {
  const description = values.description.trim();
  return {
    id,
    sku: values.sku.trim(),
    name: values.name.trim(),
    description: description === '' ? null : description,
    price: parseDecimal(values.price, PRICE_DECIMALS) ?? 0,
    stock: parseDecimal(values.stock, STOCK_DECIMALS) ?? 0,
    isActive: values.isActive,
    size: options.isHelmet && values.size.trim() ? values.size.trim() : null,
    colors: options.isHelmet ? values.colors : [],
    imagePath: options.imagePath,
    categoryIds: values.categoryIds,
    tags: values.tags,
  };
}
