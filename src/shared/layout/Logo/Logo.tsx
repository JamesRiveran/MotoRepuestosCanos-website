import { Link } from 'react-router';
import { business, routes } from '@/shared/config';
import { useTheme } from '../theme';
import styles from './Logo.module.css';

/** Proporción de los dos archivos del logotipo (282 × 128): el ancho se declara para que no mueva el diseño. */
const RATIO = 282 / 128;

/** Archivo del logotipo según el tema activo (no solo según el sistema). */
const SOURCES = {
  light: '/logo-canos-claro.webp', // letras negras, para fondo claro
  dark: '/logo-canos-oscuro.webp', // letras blancas, para fondo oscuro
} as const;

/** Imagen del logotipo, sin enlace. Decorativa: quien la usa da el nombre accesible. */
export function LogoImage({ height, className }: { height: number; className?: string }) {
  const { theme } = useTheme();
  return (
    <img
      src={SOURCES[theme]}
      alt=""
      width={Math.round(height * RATIO)}
      height={height}
      className={className}
      style={{ height, width: 'auto' }}
    />
  );
}

/** Logotipo con enlace al inicio (encabezado, pie, panel, inicio de sesión). */
export function Logo({ height = 44 }: { height?: number }) {
  return (
    <Link to={routes.home} className={styles.logo} aria-label={`${business.name}, ir al inicio`}>
      <LogoImage height={height} />
    </Link>
  );
}
