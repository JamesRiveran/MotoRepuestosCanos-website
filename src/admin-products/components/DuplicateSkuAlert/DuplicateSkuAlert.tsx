import { TriangleAlert } from 'lucide-react';
import styles from './DuplicateSkuAlert.module.css';

export type DuplicateSkuAlertProps = {
  duplicates: readonly { sku: string; total: number }[];
  /** Muestra en el listado los productos con ese SKU. */
  onShow: (sku: string) => void;
};

const VISIBLE = 8;

/** Aviso de SKU repetidos (RF-30, RN-01). Solo informa: nunca corrige el SKU. */
export function DuplicateSkuAlert({ duplicates, onShow }: DuplicateSkuAlertProps) {
  if (duplicates.length === 0) return null;
  const shown = duplicates.slice(0, VISIBLE);
  return (
    <section className={styles.alert} aria-labelledby="duplicados-titulo">
      <TriangleAlert size={20} aria-hidden="true" className={styles.icon} />
      <div>
        <h2 id="duplicados-titulo" className={styles.title}>
          {duplicates.length === 1
            ? 'Hay 1 SKU repetido'
            : `Hay ${duplicates.length} SKU repetidos`}
        </h2>
        <p className={styles.text}>Revisa si son el mismo producto. El sistema no los corrige.</p>
        <ul className={styles.list}>
          {shown.map((d) => (
            <li key={d.sku}>
              <button type="button" className={styles.link} onClick={() => onShow(d.sku)}>
                {d.sku} ({d.total})
              </button>
            </li>
          ))}
          {duplicates.length > VISIBLE && <li>y {duplicates.length - VISIBLE} más</li>}
        </ul>
      </div>
    </section>
  );
}
