import styles from './QuoteSteps.module.css';

export type QuoteConditionsProps = {
  /** cart: lista del carrito · product: consulta individual */
  variant: 'cart' | 'product';
  /** «3 productos · 4 unidades» y el total (solo en el carrito). */
  summary?: { label: string; total: string };
};

/** Aviso de condiciones antes de abrir WhatsApp (RF-21). */
export function QuoteConditions({ variant, summary }: QuoteConditionsProps) {
  return (
    <div>
      <ul className={styles.bullets}>
        <li>
          Esta consulta <strong>no confirma disponibilidad</strong>, no reserva productos y no es
          una compra.
        </li>
        <li>Un vendedor revisará la existencia y te responderá por WhatsApp.</li>
        <li>
          {variant === 'cart'
            ? 'Se abrirá WhatsApp con tu lista ya escrita; solo tienes que enviarla.'
            : 'Se abrirá WhatsApp con tu consulta ya escrita; solo tienes que enviarla.'}
        </li>
      </ul>
      {summary && (
        <p className={styles.summaryRow}>
          <span>{summary.label}</span>
          <strong>{summary.total}</strong>
        </p>
      )}
    </div>
  );
}
