import { Spinner } from '@/shared/ui';
import styles from './SessionLoading.module.css';

/** Mientras se lee la sesión guardada. */
export function SessionLoading() {
  return (
    <div className={styles.page}>
      <Spinner size="lg" label="Verificando la sesión" />
    </div>
  );
}
