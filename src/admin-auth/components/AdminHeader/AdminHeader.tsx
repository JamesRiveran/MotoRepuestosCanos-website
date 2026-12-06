import { Link } from 'react-router';
import { routes } from '@/shared/config';
import { Logo, ThemeToggle } from '@/shared/layout';
import { Button, cx } from '@/shared/ui';
import styles from './AdminHeader.module.css';

export type AdminHeaderProps = {
  email: string | null;
  onSignOut: () => void;
  signingOut: boolean;
};

/** Barra superior del panel (prototipo): marca, enlace al catálogo, cuenta y salida. */
export function AdminHeader({ email, onSignOut, signingOut }: AdminHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={cx('container', styles.bar)}>
        <div className={styles.brand}>
          <Logo height={40} />
          <span className={styles.badge}>Administración</span>
        </div>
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
