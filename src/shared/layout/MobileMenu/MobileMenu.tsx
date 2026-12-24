import { MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { business, mainNavigation, routes, whatsappUrl } from '@/shared/config';
import { ButtonLink, Drawer } from '@/shared/ui';
import { SocialLinks } from '../SocialLinks';
import { ThemeToggle } from '../theme';
import styles from './MobileMenu.module.css';

export type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
  /** Secciones del catálogo, en una lista compacta debajo de «Productos» (AV4, v2.25). */
  sections?: (onNavigate: () => void) => ReactNode;
};

export function MobileMenu({ open, onClose, sections }: MobileMenuProps) {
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
              {sections && item.to === routes.catalog && (
                <div className={styles.sections}>{sections(onClose)}</div>
              )}
            </li>
          ))}
        </ul>
      </nav>
      <div className={styles.contact}>
        <ButtonLink
          to={whatsappUrl()}
          size="lg"
          fullWidth
          leftIcon={<MessageCircle size={20} aria-hidden="true" />}
        >
          WhatsApp {business.whatsapp.display}
        </ButtonLink>
        <ThemeToggle variant="full" />
        <SocialLinks highlight />
      </div>
    </Drawer>
  );
}
