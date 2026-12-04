import type { RouteObject } from 'react-router';
import { AboutPage } from '@/about';
import { AdminLoginPage } from '@/admin-auth';
import { AdminProductsPage } from '@/admin-products';
import { AddToCartButton, CartPage } from '@/cart';
import { CatalogPage } from '@/catalog';
import { ContactPage } from '@/contact';
import { HomePage } from '@/home';
import { ProductDetailPage } from '@/product-detail';
import { CartQuote, ProductQuote } from '@/quote';
import { routes } from '@/shared/config';
import { AdminLayout } from './layouts/AdminLayout';
import { PublicLayout } from './layouts/PublicLayout';
import { NotFoundPage } from './pages/NotFoundPage';

export const appRoutes: RouteObject[] = [
  {
    element: <PublicLayout />,
    children: [
      { path: routes.home, element: <HomePage /> },
      {
        path: routes.catalog,
        element: (
          <CatalogPage
            renderProductActions={(product) => (
              <>
                <ProductQuote product={product} variant="icon" />
                <AddToCartButton product={product} />
              </>
            )}
          />
        ),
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
      { index: true, element: <AdminProductsPage /> },
      { path: 'login', element: <AdminLoginPage /> },
    ],
  },
];
