import { LayoutGrid, MessageCircle, Receipt, UserCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Benefit, BenefitIcon } from '@/shared/config';
import { cx } from '@/shared/ui';
import styles from './BenefitsStrip.module.css';

const ICONS: Record<BenefitIcon, ReactNode> = {
  catalog: <LayoutGrid size={24} strokeWidth={1.75} />,
  whatsapp: <MessageCircle size={24} strokeWidth={1.75} />,
  price: <Receipt size={24} strokeWidth={1.75} />,
  'no-signup': <UserCheck size={24} strokeWidth={1.75} />,
};

/**
 * Franja de beneficios bajo el carrusel (RF-49). Desde AV2 (v2.25), sin cuadros: ícono de línea en
 * rojo, título condensado y una línea de texto, separados por filetes finos.
 */
export function BenefitsStrip({ benefits }: { benefits: readonly Benefit[] }) {
  if (benefits.length === 0) return null;
  return (
    <section className={styles.strip} aria-label="Beneficios">
      <ul className={cx('container', styles.list)}>
        {benefits.map((benefit) => (
          <li key={benefit.id} className={styles.item}>
            <span className={styles.icon} aria-hidden="true">
              {ICONS[benefit.icon]}
            </span>
            <span>
              <strong className={styles.title}>{benefit.title}</strong>
              <span className={styles.text}>{benefit.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
