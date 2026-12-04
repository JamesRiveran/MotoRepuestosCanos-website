import { Outlet, ScrollRestoration } from 'react-router';
import { Footer, Header } from '@/shared/layout';
import styles from './PublicLayout.module.css';

/** Estructura del sitio público. El contador del carrito y la búsqueda se conectan en las fases 2 y 3. */
export function PublicLayout() {
  return (
    <div className={styles.layout}>
      <a href="#contenido" className={styles.skipLink}>
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
