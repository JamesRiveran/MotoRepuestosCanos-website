import type { AdminCounters } from '../../model';
import styles from './StatCards.module.css';

/** Cifras del inventario. «Stock negativo» solo aparece si hay alguno (RF-36). */
export function StatCards({
  counters,
  showStock = true,
}: {
  counters: AdminCounters | undefined;
  /** Sin «Ver existencias» no se cuenta el stock negativo. */
  showStock?: boolean;
}) {
  const items = [
    { label: 'Registrados', value: counters?.total },
    { label: 'Publicados', value: counters?.published },
    { label: 'Ocultos', value: counters?.hidden },
    { label: 'Sin fotografía', value: counters?.withoutPhoto },
  ];
  if (showStock && counters && counters.negativeStock > 0)
    items.push({ label: 'Stock negativo', value: counters.negativeStock });

  return (
    <dl className={styles.grid}>
      {items.map((item) => (
        <div key={item.label} className={styles.card}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>{item.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
