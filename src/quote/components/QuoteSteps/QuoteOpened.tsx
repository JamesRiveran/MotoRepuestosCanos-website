import styles from './QuoteSteps.module.css';

/**
 * Después de abrir WhatsApp. Nunca dice «solicitud enviada»: el envío lo hace el cliente y el
 * sitio no puede saber si ocurrió (sección 5.3).
 */
export function QuoteOpened() {
  return (
    <p className={styles.lead}>
      Para que un vendedor te responda, envíalo desde WhatsApp. Si no se abrió, usa «Abrir de
      nuevo».
    </p>
  );
}
