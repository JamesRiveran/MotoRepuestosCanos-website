import { business, whatsappUrl } from '@/shared/config';
import { ContactSection } from '../components/ContactSection/ContactSection';
import styles from './ContactPage.module.css';

/** /contacto: datos del local y ubicación (RF-43, RF-44). Sin formularios. */
export function ContactPage() {
  return (
    <>
      <title>Contacto · Motorepuestos Canos</title>
      <div className={`container ${styles.page}`}>
        <ContactSection info={business} whatsappHref={whatsappUrl()} level={1} showMap />
      </div>
    </>
  );
}
