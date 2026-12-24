import { Clock, Mail, MapPin, MessageCircle, Phone, Share2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { BusinessInfo } from '@/shared/config';
import { formatAddress } from '@/shared/format';
import { OpeningHours } from '@/shared/layout';
import { cx } from '@/shared/ui';
import { LocationCard } from './LocationCard';
import styles from './ContactCards.module.css';

export type ContactCardsProps = {
  info: BusinessInfo;
  whatsappHref: string;
  /** Incrusta el mapa de Google (solo en la página de Contacto). */
  showMap?: boolean;
};

const SOCIAL_LABELS = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' } as const;

function Card({
  icon,
  label,
  children,
  accent = false,
  wide = false,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  accent?: boolean;
  /** Ocupa el renglón entero de la grilla (AV4: las redes, al pie de los datos). */
  wide?: boolean;
}) {
  return (
    <li className={cx(styles.card, accent && styles.accent, wide && styles.wide)}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.label}>{label}</span>
      <div className={styles.value}>{children}</div>
    </li>
  );
}

/**
 * Datos de contacto del local (RF-43, RF-44). WhatsApp siempre está; cada dato pendiente
 * (`null`) se omite sin dejar huecos. La ubicación va en su propia tarjeta si hay enlace al mapa.
 */
export function ContactCards({ info, whatsappHref, showMap = false }: ContactCardsProps) {
  const socials = (Object.keys(SOCIAL_LABELS) as Array<keyof typeof SOCIAL_LABELS>).flatMap(
    (key) => (info.social[key] ? [{ key, url: info.social[key] }] : []),
  );
  const hasLocation = Boolean(info.mapUrl);

  return (
    <div className={cx(styles.layout, hasLocation && styles.withLocation)}>
      <ul className={styles.cards}>
        <Card icon={<MessageCircle size={20} />} label="WhatsApp" accent>
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={styles.big}>
            {info.whatsapp.display}
          </a>
        </Card>
        {info.secondaryPhone && (
          <Card icon={<Phone size={20} />} label="Teléfono">
            <a href={`tel:${info.secondaryPhone.tel}`}>{info.secondaryPhone.display}</a>
          </Card>
        )}
        {info.address && (
          <Card icon={<MapPin size={20} />} label="Dirección">
            {formatAddress(info.address)}
            {info.address.reference && (
              <span className={styles.note}>{info.address.reference}</span>
            )}
          </Card>
        )}
        {info.openingHours && info.openingHours.length > 0 && (
          <Card icon={<Clock size={20} />} label="Horario">
            <OpeningHours hours={info.openingHours} />
          </Card>
        )}
        {info.email && (
          <Card icon={<Mail size={20} />} label="Correo">
            <a href={`mailto:${info.email}`}>{info.email}</a>
          </Card>
        )}
        {socials.length > 0 && (
          <Card icon={<Share2 size={20} />} label="Redes sociales" wide>
            {socials.map(({ key, url }) => (
              <a
                key={key}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.line}
              >
                {SOCIAL_LABELS[key]}
              </a>
            ))}
          </Card>
        )}
      </ul>
      {info.mapUrl && (
        <LocationCard
          address={info.address ? formatAddress(info.address) : null}
          mapUrl={info.mapUrl}
          mapEmbedUrl={showMap ? info.mapEmbedUrl : null}
        />
      )}
    </div>
  );
}
