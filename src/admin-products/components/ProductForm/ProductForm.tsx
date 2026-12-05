import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button } from '@/shared/ui';
import {
  isInSubtree,
  parseDecimal,
  PRICE_DECIMALS,
  productFormSchema,
  type CategoryOption,
  type ProductFormValues,
} from '../../model';
import { CatalogPreview } from '../CatalogPreview/CatalogPreview';
import { FormSection } from '../FormSection/FormSection';
import { ClassificationFields } from './ClassificationFields';
import { VisibilityField } from '../VisibilityField/VisibilityField';
import { InfoFields } from './InfoFields';
import styles from './ProductForm.module.css';

export type ProductFormProps = {
  defaultValues: ProductFormValues;
  categories: readonly CategoryOption[];
  helmetIds: readonly string[];
  skuMatches: readonly { id: string; name: string }[];
  onSkuChange: (sku: string) => void;
  tagSuggestions: readonly string[];
  onTagQuery: (query: string) => void;
  /** Columna de la foto (la arma la página). */
  photo: ReactNode;
  hasPhoto: boolean;
  isNew: boolean;
  submitLabel: string;
  submitting: boolean;
  onSubmit: (values: ProductFormValues, isHelmet: boolean) => void;
  onCancel: () => void;
  /** Avisa si hay cambios sin guardar. */
  onDirtyChange?: (dirty: boolean) => void;
};

/** Formulario de producto (RF-24, RF-25, RF-28, RF-30, RF-36, RF-42). */
export function ProductForm(props: ProductFormProps) {
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: props.defaultValues,
  });
  const { watch, handleSubmit, formState } = form;
  const { onSkuChange, onDirtyChange } = props;
  const sku = watch('sku');
  useEffect(() => onSkuChange(sku), [sku, onSkuChange]);
  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);

  const submit = handleSubmit((values) =>
    props.onSubmit(values, isInSubtree(values.categoryIds, props.helmetIds)),
  );

  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <div className={styles.columns}>
        <div className={styles.main}>
          <Controller
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <VisibilityField
                checked={field.value}
                onChange={field.onChange}
                isNew={props.isNew}
              />
            )}
          />
          <FormSection title="Información del producto">
            <InfoFields form={form} skuMatches={props.skuMatches} />
          </FormSection>
          <FormSection title="Clasificación">
            <ClassificationFields
              form={form}
              categories={props.categories}
              helmetIds={props.helmetIds}
              tagSuggestions={props.tagSuggestions}
              onTagQuery={props.onTagQuery}
            />
          </FormSection>
        </div>
        <div className={styles.side}>
          <FormSection title="Fotografía">{props.photo}</FormSection>
          <CatalogPreview
            name={watch('name')}
            price={parseDecimal(watch('price'), PRICE_DECIMALS)}
            hasPhoto={props.hasPhoto}
            isActive={watch('isActive')}
          />
        </div>
      </div>
      <div className={styles.footer}>
        <Button variant="secondary" onClick={props.onCancel} disabled={props.submitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={props.submitting}>
          {props.submitLabel}
        </Button>
      </div>
    </form>
  );
}
