import { Eye, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { ProductThumb } from '@/catalog';
import { formatColones } from '@/shared/format';
import { IconButton, Switch } from '@/shared/ui';
import { formatTaxRate, type AdminProduct } from '../../model';
import { StockValue } from '../StockValue/StockValue';
import type { TablePermissions } from './ProductsTable';
import styles from './ProductsTable.module.css';

export type ProductRowProps = {
  product: AdminProduct;
  imageUrl: string | null;
  editHref: string;
  selected: boolean;
  onSelect: (selected: boolean) => void;
  onToggleVisibility: (isActive: boolean) => void;
  onDelete: () => void;
  busy: boolean;
  permissions: TablePermissions;
};

export function ProductRow({
  product,
  imageUrl,
  editHref,
  selected,
  onSelect,
  onToggleVisibility,
  onDelete,
  busy,
  permissions,
}: ProductRowProps) {
  const category = product.categories[0]?.name;
  const extra = product.categories.length > 1 ? ` y ${product.categories.length - 1} más` : '';
  return (
    <tr className={styles.row}>
      {permissions.publish && (
        <td className={styles.select}>
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => onSelect(e.target.checked)}
            aria-label={`Seleccionar ${product.name}`}
          />
        </td>
      )}
      <td className={styles.product}>
        <ProductThumb imageUrl={imageUrl} alt="" size="mini" className={styles.thumb} />
        <div>
          <Link to={editHref} className={styles.name}>
            {product.name}
          </Link>
          <span className={styles.meta}>
            SKU {product.sku}
            {!product.imagePath && ' · sin foto'}
          </span>
        </div>
      </td>
      <td className={styles.category} data-label="Categoría">
        {category ? `${category}${extra}` : <span className={styles.missing}>Sin categoría</span>}
      </td>
      <td className={styles.number} data-label="Precio">
        {formatColones(product.price)}
      </td>
      <td data-label="IVA">{formatTaxRate(product.taxRate)}</td>
      {permissions.stock && (
        <td className={styles.number} data-label="Stock">
          {product.stock !== null && <StockValue stock={product.stock} />}
        </td>
      )}
      <td data-label="Publicado">
        {permissions.publish ? (
          <Switch
            checked={product.isActive}
            onCheckedChange={onToggleVisibility}
            label={product.isActive ? 'Publicado' : 'Oculto'}
            disabled={busy}
          />
        ) : (
          <span className={styles.status}>{product.isActive ? 'Publicado' : 'Oculto'}</span>
        )}
      </td>
      <td className={styles.actions}>
        <Link to={editHref} className={styles.edit}>
          {permissions.edit ? (
            <>
              <Pencil size={16} aria-hidden="true" /> Editar
            </>
          ) : (
            <>
              <Eye size={16} aria-hidden="true" /> Ver
            </>
          )}
        </Link>
        {permissions.delete && (
          <IconButton
            label={`Eliminar ${product.name}`}
            icon={<Trash2 size={18} />}
            size="sm"
            onClick={onDelete}
          />
        )}
      </td>
    </tr>
  );
}
