import { Link } from 'react-router';
import { business, mainNavigation, whatsappUrl } from '@/shared/config';
import { cx } from '@/shared/ui';
import { Logo } from '../Logo/Logo';
import { SocialLinks } from '../SocialLinks';
import styles from './Footer.module.css';

/** Pie de página. Las secciones del catálogo se agregan en la fase 2 y el contenido completo en la 5. */
export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={cx('container', styles.grid)}>
        <div className={styles.brand}>
          <Logo height={52} />
          <p className={styles.tagline}>{business.tagline}</p>
          <SocialLinks />
        </div>
        <nav aria-label="Pie de página">
          <h2 className={styles.heading}>Navegación</h2>
          <ul className={styles.list}>
            {mainNavigation.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className={styles.heading}>Contacto</h2>
          <ul className={styles.list}>
            <li>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
                WhatsApp {business.whatsapp.display}
              </a>
            </li>
            {business.address && <li>{business.address}</li>}
            {business.openingHours && <li>{business.openingHours}</li>}
            {business.email && (
              <li>
                <a href={`mailto:${business.email}`}>{business.email}</a>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className={styles.legal}>
        <div className="container">
          © {year} {business.name}. Precios en colones con el impuesto que corresponda. La
          disponibilidad se confirma por WhatsApp.
        </div>
      </div>
    </footer>
  );
}
