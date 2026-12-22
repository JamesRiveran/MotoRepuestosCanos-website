import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from 'react-router';
import { ToastProvider } from '@/shared/ui';

/** Muestra la URL actual para comprobar los filtros sincronizados. */
function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location">{`${location.pathname}${location.search}`}</output>;
}

/** Separa ruta y consulta para pasar un estado inicial a la navegación. */
function splitRoute(route: string) {
  const [pathname, search = ''] = route.split('?');
  return { pathname, search: search ? `?${search}` : '' };
}

/**
 * Renderiza con TanStack Query (sin reintentos), avisos y un router en memoria con datos (lo exige
 * `useBlocker`). Fuera de `path` no se dibuja nada, pero la URL sigue a la vista.
 */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', path = '*', state }: { route?: string; path?: string; state?: unknown } = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const router = createMemoryRouter(
    [
      {
        element: (
          <>
            <Outlet />
            <LocationProbe />
          </>
        ),
        children: [{ path, element: ui }, ...(path === '*' ? [] : [{ path: '*', element: null }])],
      },
    ],
    { initialEntries: [state === undefined ? route : { ...splitRoute(route), state }] },
  );
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}
