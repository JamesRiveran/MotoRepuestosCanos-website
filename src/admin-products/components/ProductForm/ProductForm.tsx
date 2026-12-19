import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Button } from '@/shared/ui';
import {
  isInSubtree,
  previewFinalPrice,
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

/** Qué partes del formulario puede cambiar quien lo usa (roles del panel, v2.14). */
export type FormPermissions = {
  /** «Crear y editar productos»: datos, precio, categorías y etiquetas. */
  edit: boolean;
  /** «Ver existencias»: el campo de stock (D1: sin él no aparece). */
  stock: boolean;
  /** «Publicar y ocultar»: el interruptor (D3: sin él no aparece). */
  publish: boolean;
  /** Si hay algo que guardar (si no, no hay botón de guardar). */
  save: boolean;
};

const ALL_FORM_PERMISSIONS: FormPermissions = {
  edit: true,
  stock: true,
  publish: true,
  save: true,
};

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
  permissions?: FormPermissions;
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

  const can = props.permissions ?? ALL_FORM_PERMISSIONS;
  const submit = handleSubmit((values) =>
    props.onSubmit(values, isInSubtree(values.categoryIds, props.helmetIds)),
  );

  return (
    <form onSubmit={submit} noValidate className={styles.form}>
      <div className={styles.columns}>
        <div className={styles.main}>
          {can.publish && (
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
          )}
          <FormSection title="Información del producto">
            <fieldset disabled={!can.edit} className={styles.fieldset}>
              <InfoFields form={form} skuMatches={props.skuMatches} showStock={can.stock} />
            </fieldset>
          </FormSection>
          <FormSection title="Clasificación">
            <fieldset disabled={!can.edit} className={styles.fieldset}>
              <ClassificationFields
                form={form}
                categories={props.categories}
                helmetIds={props.helmetIds}
                tagSuggestions={props.tagSuggestions}
                onTagQuery={props.onTagQuery}
              />
            </fieldset>
          </FormSection>
        </div>
        <div className={styles.side}>
          <FormSection title="Fotografía">{props.photo}</FormSection>
          <CatalogPreview
            name={watch('name')}
            price={previewFinalPrice({ basePrice: watch('basePrice'), taxRate: watch('taxRate') })}
            hasPhoto={props.hasPhoto}
            isActive={watch('isActive')}
          />
        </div>
      </div>
      <div className={styles.footer}>
        <Button variant="secondary" onClick={props.onCancel} disabled={props.submitting}>
          {can.save ? 'Cancelar' : 'Volver'}
        </Button>
        {can.save && (
          <Button type="submit" loading={props.submitting}>
            {props.submitLabel}
          </Button>
        )}
      </div>
    </form>
  );
}
