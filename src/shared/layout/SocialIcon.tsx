import { useId } from 'react';
import { cx } from '@/shared/ui';
import { SOCIAL_ICONS, type SocialIconShape, type SocialNetwork } from './social-icon-shapes';
import styles from './SocialIcon.module.css';

export type SocialIconProps = {
  network: SocialNetwork;
  size?: number;
  /** Trazo plateado con destello (v2.18). Sin él, el ícono va en `currentColor`. */
  highlight?: boolean;
};

function Shape({ shape }: { shape: SocialIconShape }) {
  const { tag, ...attributes } = shape;
  const Tag = tag;
  return <Tag {...attributes} pathLength={100} />;
}

/**
 * Ícono de una red social. Con `highlight`, el ícono va en plateado (degradado de los roles
 * `--social-metal-*`) y encima lleva dos copias de sus líneas para el destello: la del ciclo y
 * la del mouse/foco, separadas para que una no reinicie a la otra. Decorativo: el nombre lo da el
 * enlace.
 */
export function SocialIcon({ network, size = 16, highlight = false }: SocialIconProps) {
  const gradientId = useId();
  const { paint, shapes } = SOCIAL_ICONS[network];
  const color = highlight ? `url(#${gradientId})` : 'currentColor';
  const paintProps =
    paint === 'stroke'
      ? { fill: 'none', stroke: color, strokeWidth: 2 }
      : { fill: color, stroke: 'none' };
  const svgProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    'aria-hidden': true,
    focusable: false,
  } as const;

  const base = (
    <svg {...svgProps} strokeLinecap="round" strokeLinejoin="round">
      {highlight && (
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1="2"
            y1="2"
            x2="22"
            y2="22"
          >
            <stop offset="0" className={styles.stopHighlight} />
            <stop offset="0.35" className={styles.stopShade} />
            <stop offset="0.55" className={styles.stopBright} />
            <stop offset="0.75" className={styles.stopShade} />
            <stop offset="1" className={styles.stopHighlight} />
          </linearGradient>
        </defs>
      )}
      <g {...paintProps}>
        {shapes.map((shape, index) => (
          <Shape key={index} shape={shape} />
        ))}
      </g>
    </svg>
  );

  if (!highlight) return base;

  // En la figura rellena (TikTok) el destello se recorta a la figura: va por dentro, como reflejo
  const clipId = `${gradientId}-clip`;
  const shine = (phase: 'loop' | 'hover') => (
    <svg
      {...svgProps}
      className={cx(styles.shine, styles[paint], styles[phase])}
      data-testid={`social-shine-${phase}`}
    >
      {paint === 'fill' && phase === 'loop' && (
        <defs>
          <clipPath id={clipId}>
            {shapes.map((shape, index) => (
              <Shape key={index} shape={shape} />
            ))}
          </clipPath>
        </defs>
      )}
      <g clipPath={paint === 'fill' ? `url(#${clipId})` : undefined}>
        {shapes.map((shape, index) => (
          <Shape key={index} shape={shape} />
        ))}
      </g>
    </svg>
  );

  return (
    <span className={styles.box} style={{ width: size, height: size }}>
      {base}
      {shine('loop')}
      {shine('hover')}
    </span>
  );
}
