import type { RouteObject } from 'react-router';
import { AboutPage } from '@/about';
import {
  AdminLoginPage,
  AdminShell,
  RequireAdmin,
  ResetPasswordPage,
  SetPasswordPage,
} from '@/admin-auth';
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
          { path: routes.adminLogin, element: <AdminLoginPage /> },
          { path: routes.adminSetPassword, element: <SetPasswordPage /> },
          { path: routes.adminResetPassword, element: <ResetPasswordPage /> },
          {
            element: (
              <RequireAdmin>
                <AdminShell />
              </RequireAdmin>
            ),
            children: [
              {
                index: true,
                lazy: () => loadAdminProducts().then((m) => ({ Component: m.AdminProductsPage })),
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
];
