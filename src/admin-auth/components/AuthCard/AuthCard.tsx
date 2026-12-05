import type { ReactNode } from 'react';
import { Logo } from '@/shared/layout';
import styles from './AuthCard.module.css';

export type AuthCardProps = {
  title: string;
  lead?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
};

/** Tarjeta centrada sobre fondo oscuro para el ingreso y las contraseñas del panel. */
export function AuthCard({ title, lead, children, footer }: AuthCardProps) {
  return (
    <main id="contenido" className={styles.page}>
      <Logo height={64} />
      <section className={styles.card} aria-labelledby="auth-titulo">
        <h1 id="auth-titulo" className={styles.title}>
          {title}
        </h1>
        {lead && <p className={styles.lead}>{lead}</p>}
        {children}
        {footer && <div className={styles.footer}>{footer}</div>}
      </section>
    </main>
  );
}
