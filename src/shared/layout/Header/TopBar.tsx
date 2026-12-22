import { Clock, MapPin, Phone } from 'lucide-react';
import { business, whatsappUrl } from '@/shared/config';
import { formatAddressShort, formatOpeningTime } from '@/shared/format';
import { cx } from '@/shared/ui';
import { SocialLinks } from '../SocialLinks';
import styles from './Header.module.css';

/** Barra superior de contacto (RF-48). Los datos pendientes del negocio no se muestran. */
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
              <MapPin size={14} aria-hidden="true" /> {formatAddressShort(business.address)}
            </li>
          )}
          {business.openingHours && business.openingHours.length > 0 && (
            <li className={styles.hideOnMobile}>
              <Clock size={14} aria-hidden="true" />{' '}
              {business.openingHours
                .filter((entry) => entry.opens)
                .map((entry) => `${entry.days} ${formatOpeningTime(entry)}`)
                .join(' · ')}
            </li>
          )}
        </ul>
        <SocialLinks variant="compact" highlight />
      </div>
    </div>
  );
}
