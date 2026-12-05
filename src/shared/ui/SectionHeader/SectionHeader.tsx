import type { ReactNode } from 'react';
import { cx } from '../internal/cx';
import styles from './SectionHeader.module.css';

export type SectionHeaderProps = {
  /** Antetítulo en mayúsculas, p. ej. «Catálogo». */
  eyebrow?: string;
  title: string;
  /** id del título, para `aria-labelledby` de la sección. */
  titleId?: string;
  /** Nivel del título: 1 en la cabecera de una página, 2 en las secciones. */
  level?: 1 | 2;
  /** Fondo oscuro. */
  inverse?: boolean;
  /** Acción a la derecha, p. ej. «Ver todo el catálogo». */
  action?: ReactNode;
  className?: string;
};

/** Antetítulo y título de una sección del sitio corporativo. */
export function SectionHeader({
  eyebrow,
  title,
  titleId,
  level = 2,
  inverse = false,
  action,
  className,
}: SectionHeaderProps) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className={cx(styles.header, inverse && styles.inverse, className)}>
      <div>
        {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
        <Heading id={titleId} className={styles.title}>
          {title}
        </Heading>
      </div>
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
