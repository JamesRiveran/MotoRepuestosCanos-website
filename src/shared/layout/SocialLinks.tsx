import { business } from '@/shared/config';
import styles from './SocialLinks.module.css';

const LABELS = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' } as const;

/** Enlaces a redes sociales. Se omiten las que el negocio aún no ha confirmado. */
export function SocialLinks({ size = 18 }: { size?: number }) {
  const entries = (Object.keys(LABELS) as Array<keyof typeof LABELS>)
    .map((key) => ({ key, url: business.social[key] }))
    .filter((entry): entry is { key: keyof typeof LABELS; url: string } => Boolean(entry.url));

  if (entries.length === 0) return null;

  return (
    <ul className={styles.list} aria-label="Redes sociales">
      {entries.map(({ key, url }) => (
        <li key={key}>
          <a href={url} target="_blank" rel="noopener noreferrer" style={{ fontSize: size }}>
            {LABELS[key]}
          </a>
        </li>
      ))}
    </ul>
  );
}
