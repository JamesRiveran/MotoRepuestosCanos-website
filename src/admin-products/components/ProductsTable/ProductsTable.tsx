import type { AdminProduct } from '../../model';
import { ProductRow } from './ProductRow';
import styles from './ProductsTable.module.css';

export type ProductsTableProps = {
  products: readonly AdminProduct[];
  imageUrl: (path: string | null) => string | null;
  editHref: (id: string) => string;
  selectedIds: ReadonlySet<string>;
  onSelect: (ids: readonly string[], selected: boolean) => void;
  onToggleVisibility: (product: AdminProduct, isActive: boolean) => void;
  onDelete: (product: AdminProduct) => void;
  busyIds: ReadonlySet<string>;
  /** Qué columnas y acciones ve quien usa el panel (roles, v2.14). */
  permissions?: TablePermissions;
};

export type TablePermissions = {
  edit: boolean;
  stock: boolean;
  publish: boolean;
  delete: boolean;
};

const ALL: TablePermissions = { edit: true, stock: true, publish: true, delete: true };

/** Listado del panel: tabla en escritorio, tarjetas en móvil. */
export function ProductsTable({
  products,
  imageUrl,
  editHref,
  selectedIds,
  onSelect,
  onToggleVisibility,
  onDelete,
  busyIds,
  permissions = ALL,
}: ProductsTableProps) {
  const allSelected = products.length > 0 && products.every((p) => selectedIds.has(p.id));
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <caption className="visually-hidden">Productos del catálogo</caption>
        <thead>
          <tr>
            {permissions.publish && (
              <th scope="col" className={styles.select}>
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={(e) =>
                    onSelect(
                      products.map((p) => p.id),
                      e.target.checked,
                    )
                  }
                  aria-label="Seleccionar todos los de esta página"
                />
              </th>
            )}
            <th scope="col">Producto</th>
            <th scope="col">Categoría</th>
            <th scope="col" className={styles.number}>
              Precio
            </th>
            <th scope="col">IVA</th>
            {permissions.stock && (
              <th scope="col" className={styles.number}>
                Stock
              </th>
            )}
            <th scope="col">Publicado</th>
            <th scope="col" className={styles.actions}>
              <span className="visually-hidden">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductRow
              key={product.id}
              product={product}
              imageUrl={imageUrl(product.imagePath)}
              editHref={editHref(product.id)}
              selected={selectedIds.has(product.id)}
              onSelect={(selected) => onSelect([product.id], selected)}
              onToggleVisibility={(isActive) => onToggleVisibility(product, isActive)}
              onDelete={() => onDelete(product)}
              busy={busyIds.has(product.id)}
              permissions={permissions}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
