import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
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

/** Renderiza con TanStack Query (sin reintentos), avisos y un router en memoria. */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', path = '*', state }: { route?: string; path?: string; state?: unknown } = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter
          initialEntries={[state === undefined ? route : { ...splitRoute(route), state }]}
        >
          <Routes>
            <Route path={path} element={ui} />
          </Routes>
          <LocationProbe />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}
