import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { BackLink } from './BackLink';
import { backTo, type BackFallback } from './back-target';

function Where() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname + location.search}</output>;
}

const motor = backTo('Motor', '/productos?cat=motor');

/** `entries` simula el historial de la pestaña; `idx` es lo que React Router guarda en el navegador. */
function renderBack({
  entries,
  idx,
  fallback = motor,
}: {
  entries: string[];
  idx: number;
  fallback?: BackFallback;
}) {
  window.history.replaceState({ usr: null, key: 'k', idx }, '');
  const page = (
    <>
      <BackLink fallback={fallback} />
      <Where />
    </>
  );
  const router = createMemoryRouter(
    [
      { path: '/productos/:id', element: page },
      { path: '*', element: <Where /> },
    ],
    { initialEntries: entries, initialIndex: entries.length - 1 },
  );
  render(<RouterProvider router={router} />);
}

afterEach(() => window.history.replaceState(null, ''));

describe('BackLink', () => {
  it('entrada directa: dice a dónde va («Volver a Motor») y es un enlace a ese destino', async () => {
    renderBack({ entries: ['/productos/p1'], idx: 0 });
    const link = screen.getByRole('link', { name: 'Volver a Motor' });
    expect(link).toHaveAttribute('href', '/productos?cat=motor');
    expect(link).not.toHaveAttribute('aria-label');

    await userEvent.click(link);
    expect(screen.getByTestId('location')).toHaveTextContent('/productos?cat=motor');
  });

  it('con historial del sitio dice «Volver» y vuelve a la página anterior, con sus filtros', async () => {
    renderBack({ entries: ['/productos?cat=bujias&marca=ngk', '/productos/p1'], idx: 1 });
    const link = screen.getByRole('link', { name: 'Volver a la página anterior' });
    expect(link).toHaveTextContent(/^Volver$/);

    await userEvent.click(link);
    expect(screen.getByTestId('location')).toHaveTextContent('/productos?cat=bujias&marca=ngk');
  });

  it('entrada directa con el destino pendiente: guarda su lugar sin verse (WebKit, 22-dic)', () => {
    renderBack({ entries: ['/productos/p1'], idx: 0, fallback: { ...motor, pending: true } });
    // visibility: hidden lo saca del árbol de accesibilidad y del foco; la clase lo aplica
    const link = screen.getByText('Volver a Motor').closest('a');
    expect(link?.className).toMatch(/waiting/);
  });

  it('con historial del sitio, un destino pendiente no importa: dice «Volver» y se ve', () => {
    renderBack({
      entries: ['/productos?cat=motor', '/productos/p1'],
      idx: 1,
      fallback: { ...motor, pending: true },
    });
    const link = screen.getByRole('link', { name: 'Volver a la página anterior' });
    expect(link.className).not.toMatch(/waiting/);
  });

  it('con Ctrl (abrir en otra pestaña) no navega dentro de la pestaña actual', async () => {
    renderBack({ entries: ['/productos?cat=bujias', '/productos/p1'], idx: 1 });
    const user = userEvent.setup();
    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: 'Volver a la página anterior' }));
    await user.keyboard('{/Control}');
    expect(screen.getByTestId('location')).toHaveTextContent('/productos/p1');
  });
});
