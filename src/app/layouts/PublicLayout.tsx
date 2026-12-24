import { useCallback, useState } from 'react';
import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router';
import { useCartCount } from '@/cart';
import { CatalogSectionLinks, HeaderSearch, useCategoryTree } from '@/catalog';
import {
  BackBar,
  BackCrumbsSlotContext,
  BackFallbackContext,
  Footer,
  Header,
  LocalBusinessData,
  usePublicArea,
  type BackFallback,
  type PageBackFallback,
} from '@/shared/layout';
import { DialogHistoryCleanup } from '@/shared/ui';
import styles from './PublicLayout.module.css';

/** `handle` de una ruta pública: a dónde lleva «Volver» si se entró directo (RF-52). */
export type PublicRouteHandle = { back?: BackFallback };

/** Destino de respaldo que declara la ruta actual; sin él (el inicio) no hay botón «Volver». */
function useRouteBackFallback(): BackFallback | null {
  const matches = useMatches();
  for (let i = matches.length - 1; i >= 0; i -= 1) {
    const back = (matches[i]?.handle as PublicRouteHandle | undefined)?.back;
    if (back) return back;
  }
  return null;
}

/** Secciones del catálogo en el menú del celular (AV4): elegir una cierra el menú. */
function renderMenuSections(onNavigate: () => void) {
  return <CatalogSectionLinks onNavigate={onNavigate} />;
}

/** Estructura del sitio público: la lupa abre la búsqueda del catálogo y el carrito muestra sus unidades. */
export function PublicLayout() {
  usePublicArea();
  const [searchOpen, setSearchOpen] = useState(false);
  const cartCount = useCartCount();
  // El pie solo muestra el título «Secciones» si llegaron (AV4: sin él si fallaron)
  const categoryTree = useCategoryTree();
  const routeBack = useRouteBackFallback();
  // La ficha y el catálogo lo precisan con sus datos (categoría del producto, sección elegida);
  // se guarda con su ruta para que, al cambiar de página, nunca se vea el de la anterior
  const { pathname } = useLocation();
  const [pageBack, setPageBack] = useState<{
    pathname: string;
    fallback: Exclude<PageBackFallback, null>;
  } | null>(null);
  const declarePageBack = useCallback(
    (fallback: PageBackFallback) => setPageBack(fallback && { pathname, fallback }),
    [pathname],
  );
  const pageFallback = pageBack?.pathname === pathname ? pageBack.fallback : null;
  // Hueco de las migas de pan dentro de la franja «Volver» (AV1, v2.25)
  const [crumbsSlot, setCrumbsSlot] = useState<HTMLElement | null>(null);
  const back =
    routeBack &&
    (pageFallback === 'pending' ? { ...routeBack, pending: true } : (pageFallback ?? routeBack));

  return (
    <div className={styles.layout}>
      <a href="#contenido" className={styles.skipLink}>
        Saltar al contenido
      </a>
      <Header
        cartCount={cartCount}
        onSearchClick={() => setSearchOpen(true)}
        menuSections={renderMenuSections}
      />
      <HeaderSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <main id="contenido" className={styles.main} tabIndex={-1}>
        {back && <BackBar fallback={back} crumbsSlotRef={setCrumbsSlot} />}
        <BackFallbackContext.Provider value={declarePageBack}>
          <BackCrumbsSlotContext.Provider value={back ? crumbsSlot : null}>
            <Outlet />
          </BackCrumbsSlotContext.Provider>
        </BackFallbackContext.Provider>
      </main>
      <Footer
        sections={<CatalogSectionLinks />}
        sectionsReady={(categoryTree.data?.length ?? 0) > 0}
      />
      <LocalBusinessData />
      <ScrollRestoration />
      <DialogHistoryCleanup />
    </div>
  );
}
