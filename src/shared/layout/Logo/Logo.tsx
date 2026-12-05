import { Link } from 'react-router';
import { business, routes } from '@/shared/config';
import styles from './Logo.module.css';

/** Proporción del logotipo (512 × 258): el ancho se declara para que no mueva el diseño al cargar. */
const RATIO = 512 / 258;

/** Logotipo para fondos oscuros (texto blanco). Pendiente: versión para fondo claro. */
export function Logo({ height = 44 }: { height?: number }) {
  return (
    <Link to={routes.home} className={styles.logo} aria-label={`${business.name}, ir al inicio`}>
      <img
        src="/logo-canos.webp"
        alt=""
        width={Math.round(height * RATIO)}
        height={height}
        style={{ height, width: 'auto' }}
      />
    </Link>
  );
}
