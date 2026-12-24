import { Clock, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import type { BusinessInfo, ResponsivePhoto } from '@/shared/config';
import { formatAddress } from '@/shared/format';
import { OpeningHours, useAfterLoad } from '@/shared/layout';
import { ButtonLink } from '@/shared/ui';
import styles from './ContactHighlights.module.css';

export type ContactHighlightsProps = {
  info: BusinessInfo;
  whatsappHref: string;
  /** Foto del local, con «Cómo llegar» encima. */
  photo: ResponsivePhoto;
};

/** Ancho de la foto: la mitad del contenedor en el escritorio, todo el ancho en el celular. */
const PHOTO_SIZES = '(min-width: 1440px) 640px, (min-width: 1024px) 45vw, 100vw';

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className={styles.row}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.label}>{label}</span>
      <div className={styles.value}>{children}</div>
    </li>
  );
}

/**
 * Contacto del inicio (AV2, v2.25): los datos en una columna, separados por filetes, y una foto del
 * local con «Cómo llegar» encima (sin el mapa, que solo se incrusta en /contacto). Cada dato en
 * `null` se omite sin dejar huecos.
 */
export function ContactHighlights({ info, whatsappHref, photo }: ContactHighlightsProps) {
  // La foto se monta después de la carga: mientras llegan los datos la página es corta y, aun con
  // loading="lazy", el navegador la pedía junto con la del carrusel (el LCP del inicio)
  const afterLoad = useAfterLoad(1000);
  return (
    <div className={styles.layout}>
      <ul className={styles.rows}>
        <Row icon={<MessageCircle size={22} />} label="WhatsApp">
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={styles.big}>
            {info.whatsapp.display}
          </a>
        </Row>
        {info.secondaryPhone && (
          <Row icon={<Phone size={22} />} label="Teléfono">
            <a href={`tel:${info.secondaryPhone.tel}`}>{info.secondaryPhone.display}</a>
          </Row>
        )}
        {info.address && (
          <Row icon={<MapPin size={22} />} label="Dirección">
            {formatAddress(info.address)}
            {info.address.reference && (
              <span className={styles.note}>{info.address.reference}</span>
            )}
          </Row>
        )}
        {info.openingHours && info.openingHours.length > 0 && (
          <Row icon={<Clock size={22} />} label="Horario">
            <OpeningHours hours={info.openingHours} />
          </Row>
        )}
      </ul>
      <figure className={styles.photo}>
        {afterLoad && (
          <img
            className={styles.image}
            src={photo.src}
            srcSet={photo.srcSet}
            sizes={PHOTO_SIZES}
            width={photo.width}
            height={photo.height}
            alt={photo.alt}
            loading="lazy"
            decoding="async"
          />
        )}
        {info.mapUrl && (
          <ButtonLink
            to={info.mapUrl}
            className={styles.directions}
            leftIcon={<Navigation size={18} aria-hidden="true" />}
          >
            Cómo llegar
          </ButtonLink>
        )}
      </figure>
    </div>
  );
}
