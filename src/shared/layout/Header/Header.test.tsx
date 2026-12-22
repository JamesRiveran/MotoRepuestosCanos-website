import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { Header } from './Header';

// El plateado de las redes llega 4 s después de la carga; aquí se ve desde el principio
vi.mock('../useAfterLoad', () => ({ useAfterLoad: () => true }));

function renderHeader(props: Parameters<typeof Header>[0] = {}) {
  return render(
    <MemoryRouter initialEntries={['/productos']}>
      <Header {...props} />
    </MemoryRouter>,
  );
}

describe('Header', () => {
  it('publica su alto para lo que se fija debajo (franja del botón «Volver») y lo quita al salir', () => {
    const { unmount } = renderHeader();
    expect(document.documentElement.style.getPropertyValue('--header-offset')).toMatch(
      /^\d+(\.\d+)?px$/,
    );
    unmount();
    expect(document.documentElement.style.getPropertyValue('--header-offset')).toBe('');
  });

  it('muestra la navegación principal y marca la página actual', () => {
    renderHeader();
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Productos' })).toHaveAttribute('aria-current', 'page');
  });

  it('muestra el contador del carrito', () => {
    renderHeader({ cartCount: 3 });
    expect(screen.getByRole('link', { name: 'Carrito (3)' })).toBeInTheDocument();
  });

  it('enlaza a WhatsApp del negocio', () => {
    renderHeader();
    expect(screen.getByRole('link', { name: /Escribir por WhatsApp/ })).toHaveAttribute(
      'href',
      'https://wa.me/50600000000',
    );
  });

  it('abre el menú móvil', async () => {
    renderHeader();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    expect(screen.getByRole('dialog', { name: 'Menú' })).toBeInTheDocument();
  });

  it('las redes del menú móvil llevan el destello plateado (v2.18)', async () => {
    renderHeader();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const menu = screen.getByRole('dialog', { name: 'Menú' });
    const social = within(menu).getByRole('list', { name: 'Redes sociales' });
    expect(within(social).getAllByTestId('social-shine-loop')).toHaveLength(3);
    expect(social).toHaveClass('circle', 'highlight');
  });
});
