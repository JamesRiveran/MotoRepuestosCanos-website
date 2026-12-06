import { Facebook, Instagram } from 'lucide-react';
import type { ReactNode } from 'react';
import { business, type BusinessSocial } from '@/shared/config';
import { cx } from '@/shared/ui';
import { TikTokIcon } from './TikTokIcon';
import styles from './SocialLinks.module.css';

const NETWORKS: ReadonlyArray<{ key: keyof BusinessSocial; label: string; icon: ReactNode }> = [
  { key: 'facebook', label: 'Facebook', icon: <Facebook size={16} aria-hidden="true" /> },
  { key: 'instagram', label: 'Instagram', icon: <Instagram size={16} aria-hidden="true" /> },
  { key: 'tiktok', label: 'TikTok', icon: <TikTokIcon size={16} /> },
];

export type SocialLinksProps = {
  /** compact: íconos pequeños (barra superior) · circle: íconos con borde (pie y menú). */
  variant?: 'compact' | 'circle';
  className?: string;
};

/** Enlaces a redes sociales. Se omiten las que el negocio aún no ha confirmado. */
export function SocialLinks({ variant = 'circle', className }: SocialLinksProps) {
  const entries = NETWORKS.flatMap((network) => {
    const url = business.social[network.key];
    return url ? [{ ...network, url }] : [];
  });

  if (entries.length === 0) return null;

  return (
    <ul className={cx(styles.list, styles[variant], className)} aria-label="Redes sociales">
      {entries.map(({ key, label, icon, url }) => (
        <li key={key}>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
            {icon}
          </a>
        </li>
      ))}
    </ul>
  );
}
