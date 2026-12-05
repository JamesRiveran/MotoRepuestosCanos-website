import { formatColones } from '@/shared/format';
import { cx } from '@/shared/ui';
import styles from './CatalogPreview.module.css';

export type CatalogPreviewProps = {
  name: string;
  price: number | null;
  hasPhoto: boolean;
  isActive: boolean;
};

/** Resumen de cómo lo verá el cliente. La publicación depende solo del interruptor (RF-38). */
export function CatalogPreview({ name, price, hasPhoto, isActive }: CatalogPreviewProps) {
  return (
    <aside className={styles.preview} aria-label="Así se verá en el catálogo">
      <p className={styles.title}>Así se verá en el catálogo</p>
      <p className={styles.line}>
        {name.trim() || 'Nombre del producto'} ·{' '}
        {price !== null && price > 0 ? formatColones(price) : '₡—'} ·{' '}
        {hasPhoto ? 'con foto' : 'imagen genérica'}
      </p>
      <p className={cx(styles.state, isActive ? styles.on : styles.off)}>
        {isActive ? 'Publicado: visible en el catálogo' : 'Oculto: no aparece en el catálogo'}
      </p>
    </aside>
  );
}
