import { business, type BusinessSocial } from '@/shared/config';
import { cx } from '@/shared/ui';
import { SocialIcon } from './SocialIcon';
import styles from './SocialLinks.module.css';

const NETWORKS: ReadonlyArray<{ key: keyof BusinessSocial; label: string }> = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'tiktok', label: 'TikTok' },
];

export type SocialLinksProps = {
  /** compact: íconos pequeños (barra superior) · circle: íconos con borde (pie y menú). */
  variant?: 'compact' | 'circle';
  /**
   * Íconos en plateado con destello (v2.18): franja superior y menú móvil. Solo CSS: el destello
   * recorre las líneas del ícono unas pasadas al aparecer y una más con el mouse o el foco; sin
   * movimiento si el sistema lo pide. Sin borde alrededor; el área de cada enlace es de 44 × 44 px.
   */
  highlight?: boolean;
  className?: string;
};

/** Enlaces a redes sociales. Se omiten las que el negocio aún no ha confirmado. */
export function SocialLinks({
  variant = 'circle',
  highlight = false,
  className,
}: SocialLinksProps) {
  const entries = NETWORKS.flatMap((network) => {
    const url = business.social[network.key];
    return url ? [{ ...network, url }] : [];
  });

  if (entries.length === 0) return null;

  return (
    <ul
      className={cx(styles.list, styles[variant], highlight && styles.highlight, className)}
      aria-label="Redes sociales"
    >
      {entries.map(({ key, label, url }) => (
        <li key={key}>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
            <SocialIcon network={key} highlight={highlight} />
          </a>
        </li>
      ))}
    </ul>
  );
}
