import type { ReactNode } from 'react';
import styles from './FormSection.module.css';

/** Bloque con título dentro del formulario de producto. */
export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.title}>{title}</h2>
      {children}
    </section>
  );
}
