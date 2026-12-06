import { Map, Navigation } from 'lucide-react';
import { ButtonLink, cx } from '@/shared/ui';
import styles from './ContactCards.module.css';

export type LocationCardProps = {
  address: string | null;
  /** Indicaciones de Google Maps hasta el local. */
  mapUrl: string;
  /** Mapa incrustado; sin él, la tarjeta muestra solo el botón. */
  mapEmbedUrl: string | null;
};

/** Ubicación del local: mapa incrustado (solo en Contacto) y botón «Cómo llegar». */
export function LocationCard({ address, mapUrl, mapEmbedUrl }: LocationCardProps) {
  return (
    <div className={cx(styles.location, mapEmbedUrl && styles.withMap)}>
      {mapEmbedUrl ? (
        <iframe
          className={styles.map}
          src={mapEmbedUrl}
          title="Mapa con la ubicación de Motorepuestos Canos"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      ) : (
        <>
          <Map size={32} aria-hidden="true" className={styles.locationIcon} />
          <p className={styles.locationTitle}>Ubicación del local</p>
        </>
      )}
      {address && <p className={styles.locationAddress}>{address}</p>}
      <ButtonLink
        to={mapUrl}
        variant="secondary"
        leftIcon={<Navigation size={18} aria-hidden="true" />}
      >
        Cómo llegar
      </ButtonLink>
    </div>
  );
}
