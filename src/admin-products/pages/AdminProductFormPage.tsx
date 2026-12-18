import { ArrowLeft, SearchX } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { usePanelAccess } from '@/admin-auth';
import { getProductImageUrl } from '@/catalog';
import { routes } from '@/shared/config';
import { Button, ButtonLink, EmptyState, Spinner } from '@/shared/ui';
import { BackgroundRemover } from '../components/BackgroundRemover/BackgroundRemover';
import { ImageCropper } from '../components/ImageCropper/ImageCropper';
import { ImageField } from '../components/ImageField/ImageField';
import { ProductForm, type FormPermissions } from '../components/ProductForm/ProductForm';
import {
  useAdminCategories,
  useAdminProduct,
  useBackgroundRemover,
  useImageCropper,
  useNewProductId,
  useProductEditorState,
} from '../hooks';
import { adminErrorMessage, EMPTY_PRODUCT_FORM, toFormValues, type AdminProduct } from '../model';
import styles from './AdminProductFormPage.module.css';

function Editor({ id, product }: { id: string; product: AdminProduct | null }) {
  const navigate = useNavigate();
  const access = usePanelAccess();
  const can: FormPermissions & { photo: boolean } = {
    edit: access.modules.has('productos.editar'),
    stock: access.modules.has('existencias.ver'),
    publish: access.modules.has('productos.publicar'),
    photo: access.modules.has('fotos.editar'),
    save: false,
  };
  can.save = can.edit || can.photo || can.publish;
  const categories = useAdminCategories();
  const state = useProductEditorState(
    id,
    product,
    getProductImageUrl(product?.imagePath),
    can.photo,
  );
  const remover = useBackgroundRemover(state.image.original);
  const cropper = useImageCropper(state.image.source);
  const isNew = product === null;

  return (
    <>
      <title>{`${isNew ? 'Nuevo producto' : 'Editar producto'} · Motorepuestos Canos`}</title>
      <div className={`container ${styles.page}`}>
        <Link to={routes.admin} className={styles.back}>
          <ArrowLeft size={16} aria-hidden="true" /> Productos
        </Link>
        <header>
          <h1 className={styles.title}>
            {isNew ? 'Nuevo producto' : can.save ? 'Editar producto' : 'Producto'}
          </h1>
          <p className={styles.lead}>
            {isNew
              ? 'Completa los campos obligatorios (*).'
              : can.save
                ? `SKU ${product.sku} · los cambios se publican al guardar.`
                : `SKU ${product.sku}`}
          </p>
        </header>
        {state.saveError && (
          <p role="alert" className={styles.error}>
            {adminErrorMessage(state.saveError)}
          </p>
        )}
        <ProductForm
          defaultValues={product ? toFormValues(product) : EMPTY_PRODUCT_FORM}
          categories={categories.options}
          helmetIds={categories.helmetIds}
          skuMatches={state.skuMatches}
          onSkuChange={state.setSku}
          tagSuggestions={state.tagSuggestions}
          onTagQuery={state.setTagQuery}
          photo={
            <ImageField
              imageUrl={state.image.url}
              detail={state.image.detail}
              processing={state.image.processing}
              error={state.image.error}
              onPick={state.image.pick}
              onRemove={state.image.remove}
              readOnly={!can.photo}
            />
          }
          hasPhoto={state.image.url !== null}
          isNew={isNew}
          submitLabel={isNew ? 'Guardar producto' : 'Guardar cambios'}
          submitting={state.saving}
          onSubmit={state.submit}
          onCancel={() => navigate(routes.admin)}
          permissions={can}
        />
        <BackgroundRemover
          open={state.image.original !== null}
          remover={remover}
          processing={state.image.processing}
          error={state.image.backgroundError}
          onContinue={() => remover.options && state.image.applyBackground(remover.options)}
          onKeep={state.image.keepBackground}
          onCancel={state.image.cancelCrop}
        />
        <ImageCropper
          src={state.image.source?.url ?? null}
          cropper={cropper}
          processing={state.image.processing}
          onConfirm={() => cropper.crop && state.image.confirmCrop(cropper.crop)}
          onCancel={state.image.cancelCrop}
        />
      </div>
    </>
  );
}

/** /admin/productos/nuevo y /admin/productos/:id (RF-24, RF-25). */
export function AdminProductFormPage() {
  const { id } = useParams();
  const newId = useNewProductId();
  const query = useAdminProduct(id);

  if (!id) return <Editor id={newId} product={null} />;
  if (query.isPending) {
    return (
      <div className={styles.loading}>
        <Spinner size="lg" label="Cargando el producto" />
      </div>
    );
  }
  if (query.isError || !query.data) {
    return (
      <div className="container">
        <EmptyState
          icon={<SearchX size={32} />}
          title={query.isError ? 'No se pudo cargar el producto' : 'Este producto no existe'}
          description={
            query.isError ? adminErrorMessage(query.error) : 'Puede que se haya eliminado.'
          }
          action={
            query.isError ? (
              <Button onClick={() => query.refetch()}>Reintentar</Button>
            ) : (
              <ButtonLink to={routes.admin}>Volver a productos</ButtonLink>
            )
          }
        />
      </div>
    );
  }
  return <Editor key={query.data.id} id={query.data.id} product={query.data} />;
}
