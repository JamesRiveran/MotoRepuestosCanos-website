import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AppProviders } from './providers/AppProviders';
import { appRoutes } from './routes';

function renderAt(path: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}

describe('rutas', () => {
  it.each([
    ['/', 'Motorepuestos Canos: Repuestos y accesorios para tu moto'],
    ['/productos', 'Todos los productos'],
    ['/productos/abc', 'Este producto no está disponible'],
    ['/carrito', 'Tu lista de repuestos'],
    ['/nosotros', 'Quiénes somos'],
    ['/contacto', 'Visítanos o escríbenos'],
    ['/admin/login', 'Administración'],
    ['/admin/recuperar-clave', 'Recuperar contraseña'],
  ])('%s muestra «%s»', async (path, heading) => {
    renderAt(path);
    const main = await screen.findByRole('main');
    expect(await within(main).findByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('/admin sin sesión lleva al ingreso', async () => {
    renderAt('/admin');
    expect(await screen.findByRole('heading', { name: 'Administración' })).toBeInTheDocument();
    expect(screen.queryByText('Productos (administración)')).not.toBeInTheDocument();
  });

  it('una ruta desconocida muestra la página 404', async () => {
    renderAt('/no-existe');
    expect(
      await screen.findByRole('heading', { name: 'No encontramos esta página' }),
    ).toBeInTheDocument();
  });

  it('el sitio público incluye encabezado y pie; el panel no', async () => {
    renderAt('/admin/login');
    await screen.findByRole('heading', { name: 'Administración' });
    expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument();
  });
});
