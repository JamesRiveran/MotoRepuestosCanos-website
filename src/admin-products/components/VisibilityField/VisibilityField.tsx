import { Eye, EyeOff } from 'lucide-react';
import { Switch, cx } from '@/shared/ui';
import styles from './VisibilityField.module.css';

export type VisibilityFieldProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  isNew: boolean;
};

/** Interruptor de publicación, destacado al inicio del formulario (RF-38, sección 21 punto 11). */
export function VisibilityField({ checked, onChange, isNew }: VisibilityFieldProps) {
  const Icon = checked ? Eye : EyeOff;
  return (
    <section
      className={cx(styles.box, checked ? styles.on : styles.off)}
      aria-labelledby="visibilidad-titulo"
    >
      <Icon size={24} aria-hidden="true" className={styles.icon} />
      <div className={styles.text}>
        <h2 id="visibilidad-titulo" className={styles.title}>
          {checked ? 'Publicado: aparecerá en el catálogo' : 'Oculto: no aparecerá en el catálogo'}
        </h2>
        <p className={styles.hint}>
          {isNew ? 'Los productos nuevos empiezan ocultos. ' : ''}Solo este interruptor decide si se
          publica; el stock no influye.
        </p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} label="Publicar en el catálogo" />
    </section>
  );
}
