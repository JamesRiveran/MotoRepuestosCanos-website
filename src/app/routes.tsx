import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { AboutPage } from '@/about';
import { loadAdminScreens } from '@/admin-auth';
import { AddToCartButton, CartPage } from '@/cart';
import { CatalogPage, type CatalogProduct } from '@/catalog';
import { ContactPage } from '@/contact';
import { HomePage } from '@/home';
import { ProductDetailPage } from '@/product-detail';
import { CartQuote, ProductQuote } from '@/quote';
import { routes } from '@/shared/config';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { RootLayout } from './layouts/RootLayout';
import { NotFoundPage } from './pages/NotFoundPage';

/** Pantallas de productos del panel: se descargan solo al entrar (carga diferida). */
const loadAdminProducts = () => import('@/admin-products');

/** Una pantalla de acceso al panel, en carga diferida. */
const adminScreen =
  (pick: (m: Awaited<ReturnType<typeof loadAdminScreens>>) => ComponentType) => () =>
    loadAdminScreens().then((m) => ({ Component: pick(m) }));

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
            element: <CatalogPage renderProductActions={productActions} />,
          },
          { path: routes.productPattern, element: <ProductDetailPage /> },
          { path: routes.cart, element: <CartPage quoteAction={<CartQuote />} /> },
          { path: routes.about, element: <AboutPage /> },
          { path: routes.contact, element: <ContactPage /> },
          { path: '*', element: <NotFoundPage /> },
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
                    lazy: () =>
                      loadAdminProducts().then((m) => ({ Component: m.AdminProductsPage })),
                  },
                  {
                    path: routes.adminNewProduct,
                    lazy: () =>
                      loadAdminProducts().then((m) => ({ Component: m.AdminProductFormPage })),
                  },
                  {
                    path: routes.adminProductPattern,
                    lazy: () =>
                      loadAdminProducts().then((m) => ({ Component: m.AdminProductFormPage })),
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
