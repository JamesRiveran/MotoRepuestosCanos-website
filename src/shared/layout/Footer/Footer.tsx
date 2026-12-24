import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { business, mainNavigation, whatsappUrl } from '@/shared/config';
import { formatAddress } from '@/shared/format';
import { cx } from '@/shared/ui';
import { Logo } from '../Logo/Logo';
import { OpeningHours } from '../OpeningHours/OpeningHours';
import { SocialLinks } from '../SocialLinks';
import styles from './Footer.module.css';

export type FooterProps = {
  /** Enlaces a las secciones del catálogo (los pone la app desde el módulo catalog). */
  sections?: ReactNode;
  /**
   * Las secciones ya llegaron y hay al menos una. Mientras cargan o si fallaron, su columna queda
   * reservada sin el título «Secciones» (AV4), así el pie no se mueve cuando llegan.
   */
  sectionsReady?: boolean;
};

/** Pie de página (RF-50). Los datos pendientes del negocio no se muestran. */
export function Footer({ sections, sectionsReady = true }: FooterProps) {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={cx('container', styles.grid, sections != null && styles.withSections)}>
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
        {sections != null &&
          (sectionsReady ? (
            <nav aria-label="Secciones del catálogo">
              <h2 className={styles.heading}>Secciones</h2>
              {sections}
            </nav>
          ) : (
            <div aria-hidden="true">
              <h2 className={cx(styles.heading, styles.pendingHeading)}>Secciones</h2>
            </div>
          ))}
        <div>
          <h2 className={styles.heading}>Contacto</h2>
          <ul className={styles.list}>
            <li>
              <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer">
                WhatsApp {business.whatsapp.display}
              </a>
            </li>
            {business.secondaryPhone && (
              <li>
                <a href={`tel:${business.secondaryPhone.tel}`}>
                  Teléfono {business.secondaryPhone.display}
                </a>
              </li>
            )}
            {business.address && <li>{formatAddress(business.address)}</li>}
            {business.mapUrl && (
              <li>
                <a href={business.mapUrl} target="_blank" rel="noopener noreferrer">
                  Ver en Google Maps
                </a>
              </li>
            )}
            {business.openingHours && business.openingHours.length > 0 && (
              <li>
                <h3 className={styles.subheading}>Horario</h3>
                <OpeningHours hours={business.openingHours} />
              </li>
            )}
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
          © {year} {business.name}. Precios finales en colones. La disponibilidad se confirma por
          WhatsApp.
        </div>
      </div>
    </footer>
  );
}
