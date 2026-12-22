import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { AboutPage } from '@/about';
import { loadAdminScreens, type PanelRouteHandle } from '@/admin-auth';
import { AddToCartButton, CartPage } from '@/cart';
import { CatalogPage, type CatalogProduct } from '@/catalog';
import { ContactPage } from '@/contact';
import { HomePage } from '@/home';
import { ProductDetailPage } from '@/product-detail';
import { CartQuote, ProductQuote } from '@/quote';
import { routes } from '@/shared/config';
import { CATALOG_BACK, HOME_BACK, untilPageDeclares } from '@/shared/layout';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout, type PublicRouteHandle } from './layouts/PublicLayout';
import { RootLayout } from './layouts/RootLayout';
import { NotFoundPage } from './pages/NotFoundPage';

/** Pantallas de productos del panel: se descargan solo al entrar (carga diferida). */
const loadAdminProducts = () => import('@/admin-products');
/** «Accesos» (solo administrador), también en diferido. */
const loadAdminAccess = () => import('@/admin-access');

/** Sección del panel que exige cada ruta (roles, v2.14). Solo decide qué se muestra. */
const needs = (panelSection: PanelRouteHandle['panelSection']): PanelRouteHandle => ({
  panelSection,
});

/** Una pantalla de acceso al panel, en carga diferida. */
const adminScreen =
  (pick: (m: Awaited<ReturnType<typeof loadAdminScreens>>) => ComponentType) => () =>
    loadAdminScreens().then((m) => ({ Component: pick(m) }));

/** Destino de «Volver» si se entró directo (RF-52); la ficha y el catálogo lo precisan con sus datos. */
const back = (fallback: PublicRouteHandle['back']): PublicRouteHandle => ({ back: fallback });

/** Botones de cada tarjeta de producto: consulta por WhatsApp y «Agregar» al carrito. */
function productActions(product: CatalogProduct) {
  return (
    <>
      <ProductQuote product={product} variant="icon" />
      <AddToCartButton product={product} />
    </>
  );
}

export const appRoutes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: routes.home, element: <HomePage renderProductActions={productActions} /> },
          {
            path: routes.catalog,
            // El catálogo y la ficha precisan el destino con sus datos: hasta entonces, espera
            handle: back(untilPageDeclares(HOME_BACK)),
            element: <CatalogPage renderProductActions={productActions} />,
          },
          {
            path: routes.productPattern,
            handle: back(untilPageDeclares(CATALOG_BACK)),
            element: <ProductDetailPage />,
          },
          {
            path: routes.cart,
            handle: back(CATALOG_BACK),
            element: <CartPage quoteAction={<CartQuote />} />,
          },
          { path: routes.about, handle: back(HOME_BACK), element: <AboutPage /> },
          { path: routes.contact, handle: back(HOME_BACK), element: <ContactPage /> },
          { path: '*', handle: back(HOME_BACK), element: <NotFoundPage /> },
        ],
      },
      {
        path: routes.admin,
        element: <AdminLayout />,
        children: [
          {
            // Todas las pantallas del panel comparten la sesión
            lazy: adminScreen((m) => m.AdminSessionRoute),
            children: [
              { path: routes.adminLogin, lazy: adminScreen((m) => m.AdminLoginPage) },
              { path: routes.adminSetPassword, lazy: adminScreen((m) => m.SetPasswordPage) },
              { path: routes.adminResetPassword, lazy: adminScreen((m) => m.ResetPasswordPage) },
              {
                lazy: adminScreen((m) => m.ProtectedShell),
                children: [
                  {
                    index: true,
                    handle: needs('productos.ver'),
                    lazy: () =>
                      loadAdminProducts().then((m) => ({ Component: m.AdminProductsPage })),
                  },
                  {
                    path: routes.adminNewProduct,
                    handle: needs('productos.editar'),
                    lazy: () =>
                      loadAdminProducts().then((m) => ({ Component: m.AdminProductFormPage })),
                  },
                  {
                    path: routes.adminProductPattern,
                    handle: needs('productos.ver'),
                    lazy: () =>
                      loadAdminProducts().then((m) => ({ Component: m.AdminProductFormPage })),
                  },
                  {
                    path: routes.adminAccess,
                    handle: needs('accesos'),
                    lazy: () => loadAdminAccess().then((m) => ({ Component: m.AdminAccessPage })),
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];
