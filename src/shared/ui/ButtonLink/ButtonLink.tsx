import type { MouseEventHandler, ReactNode } from 'react';
import { Link } from 'react-router';
import type { ButtonSize, ButtonVariant } from '../Button/Button';
import buttonStyles from '../Button/Button.module.css';
import { cx } from '../internal/cx';
import styles from './ButtonLink.module.css';

export type ButtonLinkProps = {
  /** Ruta interna (`/productos`) o URL externa (`https://…`, `tel:`, `mailto:`). */
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  className?: string;
  /** Nombre accesible cuando debe decir más que el texto visible (debe empezar con él). */
  'aria-label'?: string;
  /** Solo enlaces internos; con `preventDefault()` la navegación queda a cargo de quien llama. */
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  children: ReactNode;
};

const isExternal = (to: string) => /^(https?:|tel:|mailto:)/.test(to);

/** Enlace con el aspecto de `Button`. Las URL web externas abren en otra pestaña. */
export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leftIcon,
  className,
  'aria-label': ariaLabel,
  onClick,
  children,
}: ButtonLinkProps) {
  const classes = cx(
    buttonStyles.button,
    buttonStyles[variant],
    buttonStyles[size],
    fullWidth && buttonStyles.fullWidth,
    styles.link,
    className,
  );
  const body = (
    <>
      {leftIcon}
      <span>{children}</span>
    </>
  );

  if (!isExternal(to)) {
    return (
      <Link to={to} className={classes} aria-label={ariaLabel} onClick={onClick}>
        {body}
      </Link>
    );
  }
  const newTab = to.startsWith('http');
  return (
    <a
      href={to}
      className={classes}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener noreferrer' : undefined}
    >
      {body}
    </a>
  );
}
