import { Menu, MessageCircle, Search, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { business, mainNavigation, routes, whatsappUrl } from '@/shared/config';
import { cx, IconButton } from '@/shared/ui';
import { Logo } from '../Logo/Logo';
import { MobileMenu } from '../MobileMenu/MobileMenu';
import { TopBar } from './TopBar';
import styles from './Header.module.css';

export type HeaderProps = {
  /** Cantidad de productos en el carrito (la conecta la app en la fase 3). */
  cartCount?: number;
  /** Abre la búsqueda (fase 2). Sin función, el botón lleva al catálogo. */
  onSearchClick?: () => void;
};

export function Header({ cartCount = 0, onSearchClick }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className={styles.header}>
      <TopBar />
      <div className={cx('container', styles.bar)}>
        <IconButton
          className={styles.menuButton}
          label="Abrir menú"
          icon={<Menu size={24} />}
          variant="inverse"
          onClick={() => setMenuOpen(true)}
        />
        <Logo />
        <nav aria-label="Principal" className={styles.nav}>
          <ul className={styles.navList}>
            {mainNavigation.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === routes.home}
                  className={({ isActive }) => cx(styles.navLink, isActive && styles.active)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.actions}>
          {onSearchClick ? (
            <IconButton
              label="Buscar productos"
              icon={<Search size={22} />}
              variant="inverse"
              onClick={onSearchClick}
            />
          ) : (
            <Link to={routes.catalog} className={styles.iconLink} aria-label="Buscar productos">
              <Search size={22} aria-hidden="true" />
            </Link>
          )}
          <Link
            to={routes.cart}
            className={styles.iconLink}
            aria-label={cartCount > 0 ? `Carrito (${cartCount})` : 'Carrito'}
          >
            <ShoppingCart size={22} aria-hidden="true" />
            {cartCount > 0 && (
              <span aria-hidden="true" className={styles.count}>
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </Link>
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.whatsapp}
            aria-label={`Escribir por WhatsApp al ${business.whatsapp.display}`}
          >
            <MessageCircle size={20} aria-hidden="true" />
            <span className={styles.whatsappText}>WhatsApp</span>
          </a>
        </div>
      </div>
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </header>
  );
}
