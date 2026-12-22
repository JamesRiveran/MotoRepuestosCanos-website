import { business, type BusinessSocial } from '@/shared/config';
import { cx } from '@/shared/ui';
import { SocialIcon } from './SocialIcon';
import { useAfterLoad } from './useAfterLoad';
import { usePageVisible } from './usePageVisible';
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
   * Íconos en plateado con destello (v2.18): franja superior y menú móvil. Animación en CSS: el
   * destello recorre las líneas del ícono en un ciclo sin fin con descanso (excepción a WCAG 2.2.2
   * aprobada por el negocio), más una pasada con el mouse o el foco; se pausa con la pestaña oculta
   * y no existe si el sistema pide menos movimiento. Llega 4 s después de la carga (antes, el
   * ícono normal). Sin borde; enlaces de 44 × 44 px desde el principio.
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
  const visible = usePageVisible();
  /*
   * El plateado y el destello llegan 4 s después de la carga. Pintados desde el primer cuadro, sus
   * degradados atrasaban el primer pintado (Lighthouse móvil local 93 → 73, 22-dic); el área de
   * 44 px sí está desde el principio, así que no se mueve nada (CLS 0).
   */
  const loaded = useAfterLoad(4000);
  const shine = highlight && loaded;
  const entries = NETWORKS.flatMap((network) => {
    const url = business.social[network.key];
    return url ? [{ ...network, url }] : [];
  });

  if (entries.length === 0) return null;

  return (
    <ul
      className={cx(
        styles.list,
        styles[variant],
        highlight && styles.highlight,
        shine && !visible && styles.paused,
        className,
      )}
      aria-label="Redes sociales"
    >
      {entries.map(({ key, label, url }) => (
        <li key={key}>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
            <SocialIcon network={key} highlight={shine} />
          </a>
        </li>
      ))}
    </ul>
  );
}
