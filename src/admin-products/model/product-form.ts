import { z } from 'zod';
import { customerTaxNote, formatColones } from '@/shared/format';
import type { AdminProduct } from './admin-product';
import { parseDecimal } from './decimal';
import {
  BASE_PRICE_DECIMALS,
  DEFAULT_TAX_RATE,
  finalPrice,
  MAX_TAX_RATE,
  TAX_RATE_DECIMALS,
} from './final-price';

export const STOCK_DECIMALS = 3;
const STOCK_LIMIT = 999_999_999;

const parseBasePrice = (v: string) => parseDecimal(v, BASE_PRICE_DECIMALS);
const parseTaxRate = (v: string) => {
  const rate = parseDecimal(v, TAX_RATE_DECIMALS);
  return rate !== null && rate >= 0 && rate <= MAX_TAX_RATE ? rate : null;
};

/** Campos del formulario de producto (los números se escriben como texto). */
const productFormFields = z.object({
  sku: z.string().trim().min(1, 'Escribe el SKU.').max(60, 'Usa como máximo 60 caracteres.'),
  name: z.string().trim().min(1, 'Escribe el nombre.').max(200, 'Usa como máximo 200 caracteres.'),
  description: z.string().max(4000, 'Usa como máximo 4000 caracteres.'),
  basePrice: z
    .string()
    .trim()
    .min(1, 'Escribe el precio.')
    .refine((v) => parseBasePrice(v) !== null, 'Escribe un número, por ejemplo 2475.')
    .refine((v) => (parseBasePrice(v) ?? 0) > 0, 'El precio sin IVA debe ser mayor que ₡0.'),
  taxRate: z
    .string()
    .trim()
    .min(1, 'Escribe la tarifa.')
    .refine((v) => parseTaxRate(v) !== null, 'La tarifa va de 0 a 100.'),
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

/** Validación del formulario: los campos y que el precio final no quede en ₡0 (la base lo rechaza). */
export const productFormSchema = productFormFields.superRefine((values, ctx) => {
  if (previewFinalPrice(values) === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['basePrice'],
      message: 'Con esta tarifa el precio final quedaría en ₡0.',
    });
  }
});

export type ProductFormValues = z.infer<typeof productFormFields>;

/**
 * Precio final que verá el cliente, para la vista previa del formulario (v2.15, decisión A), o null
 * si el precio sin IVA o la tarifa todavía no son válidos. Lo que se guarda lo calcula la base.
 */
export function previewFinalPrice(
  values: Pick<ProductFormValues, 'basePrice' | 'taxRate'>,
): number | null {
  const base = parseBasePrice(values.basePrice);
  const rate = parseTaxRate(values.taxRate);
  if (base === null || base <= 0 || rate === null) return null;
  return finalPrice(base, rate);
}

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  sku: '',
  name: '',
  description: '',
  basePrice: '',
  taxRate: String(DEFAULT_TAX_RATE),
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
    basePrice: toInputNumber(product.basePrice),
    taxRate: toInputNumber(product.taxRate),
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
  basePrice: number;
  taxRate: number;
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
    basePrice: parseBasePrice(values.basePrice) ?? 0,
    taxRate: parseTaxRate(values.taxRate) ?? DEFAULT_TAX_RATE,
    stock: parseDecimal(values.stock, STOCK_DECIMALS) ?? 0,
    isActive: values.isActive,
    size: options.isHelmet && values.size.trim() ? values.size.trim() : null,
    colors: options.isHelmet ? values.colors : [],
    imagePath: options.imagePath,
    categoryIds: values.categoryIds,
    tags: values.tags,
  };
}

/**
 * Texto de la vista previa del precio en el formulario (v2.21, aprobado el 22-dic): con IVA,
 * «El cliente verá: ₡X · IVA incluido»; exento, «El cliente verá: ₡X (sin nota de IVA por ser
 * exento)», porque al cliente ya no se le indica que un producto es exento.
 */
export function finalPricePreviewText(finalPrice: number, taxRate: number): string {
  const price = `El cliente verá: ${formatColones(finalPrice)}`;
  const note = customerTaxNote(taxRate);
  return note === null ? `${price} (sin nota de IVA por ser exento)` : `${price} · ${note}`;
}
