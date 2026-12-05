import { CloudOff } from 'lucide-react';
import { Spinner } from '@/shared/ui';
import styles from './QuoteSteps.module.css';

/** Mientras se revalida el carrito contra la base (RF-33). */
export function QuoteChecking() {
  return (
    <div className={styles.center} role="status">
      <Spinner size="lg" label="" />
      <p className={styles.lead}>
        Revisamos que cada producto siga disponible en el catálogo y con el mismo precio.
      </p>
    </div>
  );
}

/** No se pudo revalidar: no se abre WhatsApp con datos sin verificar. */
export function QuoteError() {
  return (
    <div className={styles.center}>
      <CloudOff size={36} aria-hidden="true" />
      <p className={styles.lead}>Revisa tu conexión a internet e inténtalo de nuevo.</p>
    </div>
  );
}
