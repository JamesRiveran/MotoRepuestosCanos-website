import { Link, NavLink } from 'react-router';
import { routes } from '@/shared/config';
import { Logo, ThemeToggle } from '@/shared/layout';
import { Button, cx } from '@/shared/ui';
import styles from './AdminHeader.module.css';

export type AdminHeaderProps = {
  email: string | null;
  /** Secciones del panel que puede abrir quien tiene la sesión. */
  links: readonly { to: string; label: string }[];
  onSignOut: () => void;
  signingOut: boolean;
};

/** Barra superior del panel: marca, secciones, enlace al catálogo, cuenta y salida. */
export function AdminHeader({ email, links, onSignOut, signingOut }: AdminHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={cx('container', styles.bar)}>
        <div className={styles.brand}>
          <Logo height={40} />
          <span className={styles.badge}>Administración</span>
        </div>
        {links.length > 1 && (
          <nav aria-label="Secciones del panel" className={styles.sections}>
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end
                className={({ isActive }) => cx(styles.section, isActive && styles.current)}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        )}
        <nav aria-label="Cuenta" className={styles.account}>
          <Link to={routes.catalog} className={cx(styles.link, styles.hideOnMobile)}>
            Ver catálogo
          </Link>
          {email && <span className={cx(styles.email, styles.hideOnMobile)}>{email}</span>}
          <ThemeToggle />
          <Button variant="secondary" size="sm" onClick={onSignOut} loading={signingOut}>
            Salir
          </Button>
        </nav>
      </div>
    </header>
  );
}
