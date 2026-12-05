import { Map } from 'lucide-react';
import { ButtonLink } from '@/shared/ui';
import styles from './ContactCards.module.css';

export type LocationCardProps = {
  address: string | null;
  mapUrl: string;
};

/** Ubicación del local con enlace a Google Maps (sin mapas incrustados ni formularios). */
export function LocationCard({ address, mapUrl }: LocationCardProps) {
  return (
    <div className={styles.location}>
      <Map size={32} aria-hidden="true" className={styles.locationIcon} />
      <p className={styles.locationTitle}>Ubicación del local</p>
      {address && <p className={styles.locationAddress}>{address}</p>}
      <ButtonLink to={mapUrl} variant="secondary">
        Abrir en Google Maps
      </ButtonLink>
    </div>
  );
}
