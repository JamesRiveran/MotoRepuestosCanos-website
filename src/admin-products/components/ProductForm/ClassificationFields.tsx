import { Controller, type UseFormReturn } from 'react-hook-form';
import { Input } from '@/shared/ui';
import { isInSubtree, type CategoryOption, type ProductFormValues } from '../../model';
import { CategoryPicker } from '../CategoryPicker/CategoryPicker';
import { ChipsInput } from '../ChipsInput/ChipsInput';
import styles from './ProductForm.module.css';

export type ClassificationFieldsProps = {
  form: UseFormReturn<ProductFormValues>;
  categories: readonly CategoryOption[];
  /** Ids de Cascos y sus subcategorías: solo ahí se piden talla y colores (v2.1). */
  helmetIds: readonly string[];
  tagSuggestions: readonly string[];
  onTagQuery: (query: string) => void;
};

/** Categorías, etiquetas y, solo para cascos, talla y colores. */
export function ClassificationFields({
  form,
  categories,
  helmetIds,
  tagSuggestions,
  onTagQuery,
}: ClassificationFieldsProps) {
  const { control, register, watch, formState } = form;
  const isHelmet = isInSubtree(watch('categoryIds'), helmetIds);

  return (
    <>
      <Controller
        control={control}
        name="categoryIds"
        render={({ field, fieldState }) => (
          <CategoryPicker
            options={categories}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="tags"
        render={({ field }) => (
          <ChipsInput
            label="Etiquetas (marcas, modelos, medidas)"
            hint="Escribe y presiona Enter. Ayudan a encontrar el producto; no garantizan compatibilidad."
            values={field.value}
            onChange={field.onChange}
            placeholder="Escribe y presiona Enter"
            suggestions={tagSuggestions}
            onQueryChange={onTagQuery}
          />
        )}
      />
      {isHelmet && (
        <div className={styles.row}>
          <Input
            label="Talla"
            hint="Por ejemplo S, M, L o XL. Alimenta el filtro de cascos."
            error={formState.errors.size?.message}
            {...register('size')}
          />
          <Controller
            control={control}
            name="colors"
            render={({ field }) => (
              <ChipsInput
                label="Colores"
                hint="Escribe cada color y presiona Enter."
                values={field.value}
                onChange={field.onChange}
                placeholder="Por ejemplo Negro"
              />
            )}
          />
        </div>
      )}
    </>
  );
}
