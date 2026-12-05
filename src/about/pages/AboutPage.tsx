import { business, content, routes, whatsappUrl } from '@/shared/config';
import { cx, SectionHeader } from '@/shared/ui';
import { AboutDetails } from '../components/AboutDetails/AboutDetails';
import styles from './AboutPage.module.css';

/** /nosotros: Quiénes somos (RF-44) con el contenido que haya entregado el negocio. */
export function AboutPage() {
  return (
    <>
      <title>Quiénes somos · Motorepuestos Canos</title>
      <div className={styles.band}>
        <div className={cx('container', styles.bandInner)}>
          <SectionHeader eyebrow="Nosotros" title="Quiénes somos" level={1} inverse />
        </div>
      </div>
      <AboutDetails
        about={content.about}
        tagline={business.tagline}
        catalogHref={routes.catalog}
        whatsappHref={whatsappUrl()}
      />
    </>
  );
}
