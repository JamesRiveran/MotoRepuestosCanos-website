import { routes } from '@/shared/config';
import { ButtonLink, cx } from '@/shared/ui';
import styles from './NotFoundPage.module.css';

/** 404 (AV4, v2.25): banda con la firma diagonal; el «404» es solo textura (aria-hidden). */
export function NotFoundPage() {
  return (
    <>
      <title>Página no encontrada · Motorepuestos Canos</title>
      {/* Cierra la página: el pie sube debajo de su diagonal (PublicLayout.module.css) */}
      <div className={styles.band} data-band-end>
        <div className={cx('container', styles.inner)}>
          <span className={styles.code} aria-hidden="true">
            404
          </span>
          <h1 className={styles.title}>No encontramos esta página</h1>
          <p className={styles.text}>
            Puede que el enlace haya cambiado. Busca el repuesto que necesitas en el catálogo.
          </p>
          <ButtonLink to={routes.catalog} size="lg" className={styles.cta}>
            Ir a productos
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
