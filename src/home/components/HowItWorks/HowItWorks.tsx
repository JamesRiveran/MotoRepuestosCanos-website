import type { HowItWorksStep } from '@/shared/config';
import { cx, SectionHeader } from '@/shared/ui';
import styles from './HowItWorks.module.css';

/** «Cómo funciona»: los pasos para cotizar por WhatsApp (RF-49). */
export function HowItWorks({ steps }: { steps: readonly HowItWorksStep[] }) {
  if (steps.length === 0) return null;
  return (
    <section className={styles.section} aria-labelledby="como-funciona-titulo">
      <div className="container">
        <SectionHeader
          eyebrow="Cómo funciona"
          title="Cotiza en tres pasos, sin registrarte"
          titleId="como-funciona-titulo"
        />
        <ol className={cx(styles.steps)}>
          {steps.map((step, i) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.number} aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className={styles.title}>{step.title}</h3>
              <p className={styles.text}>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
