import { Clock, MapPin, Phone } from 'lucide-react';
import { business, whatsappUrl } from '@/shared/config';
import { cx } from '@/shared/ui';
import { SocialLinks } from '../SocialLinks';
import styles from './Header.module.css';

/** Barra superior de contacto. Los datos pendientes del negocio no se muestran. */
export function TopBar() {
  return (
    <div className={styles.topBar}>
      <div className={cx('container', styles.topBarInner)}>
        <ul className={styles.contactList}>
          <li>
            <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
              <Phone size={14} aria-hidden="true" /> WhatsApp {business.whatsapp.display}
            </a>
          </li>
          {business.address && (
            <li className={styles.hideOnMobile}>
              <MapPin size={14} aria-hidden="true" /> {business.address}
            </li>
          )}
          {business.openingHours && (
            <li className={styles.hideOnMobile}>
              <Clock size={14} aria-hidden="true" /> {business.openingHours}
            </li>
          )}
        </ul>
        <SocialLinks size={16} />
      </div>
    </div>
  );
}
