import { useState } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { useCartCount } from '@/cart';
import { CatalogSectionLinks, HeaderSearch } from '@/catalog';
import { Footer, Header, LocalBusinessData } from '@/shared/layout';
import styles from './PublicLayout.module.css';

/** Estructura del sitio público: la lupa abre la búsqueda del catálogo y el carrito muestra sus unidades. */
export function PublicLayout() {
  const [searchOpen, setSearchOpen] = useState(false);
  const cartCount = useCartCount();

  return (
    <div className={styles.layout}>
      <a href="#contenido" className={styles.skipLink}>
        Saltar al contenido
      </a>
      <Header cartCount={cartCount} onSearchClick={() => setSearchOpen(true)} />
      <HeaderSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <main id="contenido" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer sections={<CatalogSectionLinks />} />
      <LocalBusinessData />
      <ScrollRestoration />
    </div>
  );
}
