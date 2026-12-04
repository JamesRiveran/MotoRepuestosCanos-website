import { Link } from 'react-router';
import { business, routes } from '@/shared/config';
import styles from './Logo.module.css';

/** Logotipo para fondos oscuros (texto blanco). Pendiente: versión para fondo claro. */
export function Logo({ height = 44 }: { height?: number }) {
  return (
    <Link to={routes.home} className={styles.logo} aria-label={`${business.name}, ir al inicio`}>
      <img src="/logo-canos.png" alt="" height={height} style={{ height, width: 'auto' }} />
    </Link>
  );
}
