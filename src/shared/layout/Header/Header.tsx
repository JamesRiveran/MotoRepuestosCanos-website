import { Menu, MessageCircle, Search, ShoppingCart } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { business, mainNavigation, routes, whatsappUrl } from '@/shared/config';
import { cx, IconButton } from '@/shared/ui';
import { Logo } from '../Logo/Logo';
import { MobileMenu } from '../MobileMenu/MobileMenu';
import { ThemeToggle } from '../theme';
import { TopBar } from './TopBar';
import styles from './Header.module.css';
import { useCountBump } from './useCountBump';
import { useHeaderOffset } from './useHeaderOffset';

export type HeaderProps = {
  /** Unidades en el carrito (las conecta la app desde el módulo cart). */
  cartCount?: number;
  /** Abre la búsqueda (fase 2). Sin función, el botón lleva al catálogo. */
  onSearchClick?: () => void;
  /** Secciones del catálogo bajo «Productos» en el menú del celular (las pone la app, AV4). */
  menuSections?: (onNavigate: () => void) => ReactNode;
};

export function Header({ cartCount = 0, onSearchClick, menuSections }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  useHeaderOffset(headerRef);
  const cartBumps = useCountBump(cartCount);

  return (
    <header ref={headerRef} className={styles.header}>
      <TopBar />
      <div className={cx('container', styles.bar)}>
        <IconButton
          className={styles.menuButton}
          label="Abrir menú"
          icon={<Menu size={24} />}
          variant="ghost"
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
          <ThemeToggle />
          {onSearchClick ? (
            <IconButton
              label="Buscar productos"
              icon={<Search size={22} />}
              variant="ghost"
              onClick={onSearchClick}
            />
          ) : (
            <Link to={routes.catalog} className={styles.iconLink} aria-label="Buscar productos">
              <Search size={22} aria-hidden="true" />
            </Link>
          )}
          {/* El nombre se arma con el contenido para que incluya el número que se ve (WCAG 2.5.3) */}
          <Link to={routes.cart} className={styles.iconLink}>
            {/* Al sumar un producto, el ícono da un pulso corto (fase 5); la key lo reinicia */}
            <span
              key={cartBumps}
              className={cx(styles.cartIcon, cartBumps > 0 && styles.cartPulse)}
              data-testid="cart-icon"
              aria-hidden="true"
            >
              <ShoppingCart size={22} />
            </span>
            {cartCount > 0 ? (
              <>
                <span className="visually-hidden">Carrito (</span>
                <span className={styles.count}>{cartCount > 99 ? '99+' : cartCount}</span>
                <span className="visually-hidden">)</span>
              </>
            ) : (
              <span className="visually-hidden">Carrito</span>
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
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} sections={menuSections} />
    </header>
  );
}
