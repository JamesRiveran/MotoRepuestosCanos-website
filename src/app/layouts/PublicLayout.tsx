import { useState } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { HeaderSearch } from '@/catalog';
import { Footer, Header } from '@/shared/layout';
import styles from './PublicLayout.module.css';

/** Estructura del sitio público. La lupa abre la búsqueda del catálogo; el carrito se conecta en la fase 3. */
export function PublicLayout() {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className={styles.layout}>
      <a href="#contenido" className={styles.skipLink}>
        Saltar al contenido
      </a>
      <Header onSearchClick={() => setSearchOpen(true)} />
      <HeaderSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <main id="contenido" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
