import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../internal/cx';
import styles from './IconButton.module.css';

export type IconButtonProps = Omit<ComponentProps<'button'>, 'children'> & {
  /** Texto accesible obligatorio: el botón solo muestra un ícono. */
  label: string;
  icon: ReactNode;
  variant?: 'ghost' | 'inverse' | 'primary';
  size?: 'sm' | 'md';
  /** Número pequeño sobre el ícono (p. ej. productos en el carrito). 0 lo oculta. */
  badge?: number;
};

export function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = 'md',
  badge,
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const showBadge = typeof badge === 'number' && badge > 0;
  return (
    <button
      type={type}
      aria-label={showBadge ? `${label} (${badge})` : label}
      title={label}
      className={cx(styles.iconButton, styles[variant], styles[size], className)}
      {...rest}
    >
      <span aria-hidden="true" className={styles.icon}>
        {icon}
      </span>
      {showBadge && (
        <span aria-hidden="true" className={styles.badge}>
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
}
