import { NavLink } from 'react-router';
import { business, mainNavigation, routes, whatsappUrl } from '@/shared/config';
import { Drawer } from '@/shared/ui';
import { SocialLinks } from '../SocialLinks';
import { ThemeToggle } from '../theme';
import styles from './MobileMenu.module.css';

export type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
};

export function MobileMenu({ open, onClose }: MobileMenuProps) {
  return (
    <Drawer open={open} onClose={onClose} title="Menú" side="left" variant="chrome" closeOnBack>
      <nav aria-label="Menú móvil">
        <ul className={styles.list}>
          {mainNavigation.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === routes.home}
                className={styles.link}
                onClick={onClose}
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.contact}>
        <a
          href={whatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.whatsapp}
        >
          WhatsApp {business.whatsapp.display}
        </a>
        <ThemeToggle variant="full" />
        <SocialLinks highlight />
      </div>
    </Drawer>
  );
}
