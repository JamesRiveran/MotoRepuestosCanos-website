import { type UseFormReturn } from 'react-hook-form';
import { Input, Textarea } from '@/shared/ui';
import { formatColones, taxLabel } from '@/shared/format';
import {
  parseDecimal,
  previewFinalPrice,
  STOCK_DECIMALS,
  stockLevel,
  TAX_RATE_DECIMALS,
  type ProductFormValues,
} from '../../model';
import styles from './ProductForm.module.css';

export type InfoFieldsProps = {
  form: UseFormReturn<ProductFormValues>;
  /** Otros productos con el mismo SKU (aviso, no bloquea). */
  skuMatches: readonly { id: string; name: string }[];
  /** Sin «Ver existencias» el campo de stock no aparece (D1). */
  showStock?: boolean;
};

function stockHint(text: string): string {
  const value = parseDecimal(text, STOCK_DECIMALS);
  if (value !== null && stockLevel(value) === 'negative') {
    return 'Stock negativo: se señala solo en el panel. El cliente no ve el stock.';
  }
  return 'Admite decimales y negativos. El cliente no lo ve.';
}

/** SKU, nombre, descripción, precio sin IVA, tarifa de IVA (con el precio final en vivo) y stock. */
export function InfoFields({ form, skuMatches, showStock = true }: InfoFieldsProps) {
  const { register, formState, watch } = form;
  const { errors } = formState;
  const finalPrice = previewFinalPrice({
    basePrice: watch('basePrice'),
    taxRate: watch('taxRate'),
  });
  const taxRate = parseDecimal(watch('taxRate'), TAX_RATE_DECIMALS);
  const skuWarning =
    skuMatches.length > 0
      ? `Este SKU ya lo usa${skuMatches.length > 1 ? 'n' : ''}: ${skuMatches.map((m) => m.name).join(', ')}. Puedes guardarlo igual; aparecerá en el aviso de SKU repetidos.`
      : null;

  return (
    <>
      <div className={styles.row}>
        <div>
          <Input
            label="SKU"
            required
            error={errors.sku?.message}
            hint={skuWarning ? undefined : 'Código del sistema interno.'}
            {...register('sku')}
          />
          {skuWarning && !errors.sku && (
            <p className={styles.warning} role="status">
              {skuWarning}
            </p>
          )}
        </div>
      </div>
      <Input label="Nombre" required error={errors.name?.message} {...register('name')} />
      <Textarea
        label="Descripción"
        hint="Opcional. La escribe solo el administrador; el sistema no la genera."
        error={errors.description?.message}
        {...register('description')}
      />
      <div className={styles.row}>
        <Input
          label="Precio sin IVA (₡)"
          required
          inputMode="decimal"
          error={errors.basePrice?.message}
          {...register('basePrice')}
        />
        <Input
          label="Tarifa de IVA (%)"
          required
          inputMode="decimal"
          error={errors.taxRate?.message}
          hint="0 = exento"
          {...register('taxRate')}
        />
      </div>
      {/* Vista previa (v2.15, decisión A): lo que se guarda y ve el cliente lo calcula la base */}
      <p className={styles.finalPrice} role="status">
        {finalPrice !== null && finalPrice > 0 && taxRate !== null
          ? `El cliente verá: ${formatColones(finalPrice)} · ${taxLabel(taxRate)}`
          : ''}
      </p>
      <div className={styles.row}>
        {showStock && (
          <Input
            label="Stock"
            required
            inputMode="decimal"
            error={errors.stock?.message}
            hint={stockHint(watch('stock'))}
            {...register('stock')}
          />
        )}
      </div>
    </>
  );
}
