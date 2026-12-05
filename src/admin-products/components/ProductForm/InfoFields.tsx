import { Controller, type UseFormReturn } from 'react-hook-form';
import { Input, Switch, Textarea } from '@/shared/ui';
import { formatColones } from '@/shared/format';
import {
  parseDecimal,
  PRICE_DECIMALS,
  STOCK_DECIMALS,
  stockLevel,
  type ProductFormValues,
} from '../../model';
import styles from './ProductForm.module.css';

export type InfoFieldsProps = {
  form: UseFormReturn<ProductFormValues>;
  /** Otros productos con el mismo SKU (aviso, no bloquea). */
  skuMatches: readonly { id: string; name: string }[];
};

function stockHint(text: string): string {
  const value = parseDecimal(text, STOCK_DECIMALS);
  if (value !== null && stockLevel(value) === 'negative') {
    return 'Stock negativo: se señala solo en el panel. El cliente no ve el stock.';
  }
  return 'Admite decimales y negativos. El cliente no lo ve.';
}

/** SKU, nombre, descripción, precio, stock y publicación. */
export function InfoFields({ form, skuMatches }: InfoFieldsProps) {
  const { register, formState, watch, control } = form;
  const { errors } = formState;
  const price = parseDecimal(watch('price'), PRICE_DECIMALS);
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
        <div className={styles.switchField}>
          <span className={styles.switchLabel}>Visibilidad</span>
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <Switch
                checked={field.value}
                onCheckedChange={field.onChange}
                label={field.value ? 'Publicado en el catálogo' : 'Oculto del catálogo'}
              />
            )}
          />
          <span className={styles.hint}>
            Solo este interruptor decide si se publica; el stock no influye.
          </span>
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
          label="Precio final (₡, IVA incluido)"
          required
          inputMode="decimal"
          error={errors.price?.message}
          hint={
            price !== null && price > 0
              ? `Se mostrará como ${formatColones(price)}`
              : 'Precio que verá el cliente.'
          }
          {...register('price')}
        />
        <Input
          label="Stock"
          required
          inputMode="decimal"
          error={errors.stock?.message}
          hint={stockHint(watch('stock'))}
          {...register('stock')}
        />
      </div>
    </>
  );
}
