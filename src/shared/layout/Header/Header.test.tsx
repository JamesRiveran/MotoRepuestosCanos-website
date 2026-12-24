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

  it('el ícono del carrito da un pulso solo cuando sube la cantidad, no al cargar', () => {
    const { rerender } = renderHeader({ cartCount: 2 });
    const pulsing = () => screen.getByTestId('cart-icon').className.includes('cartPulse');
    expect(pulsing()).toBe(false);
    const rerenderWith = (cartCount: number) =>
      rerender(
        <MemoryRouter initialEntries={['/productos']}>
          <Header cartCount={cartCount} />
        </MemoryRouter>,
      );
    rerenderWith(3);
    expect(pulsing()).toBe(true);
    const first = screen.getByTestId('cart-icon');
    rerenderWith(4);
    // Otro aumento monta un ícono nuevo para que la animación vuelva a empezar
    expect(screen.getByTestId('cart-icon')).not.toBe(first);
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

  it('el menú móvil lista las secciones bajo «Productos» y se cierra al elegir una (AV4)', async () => {
    renderHeader({
      menuSections: (onNavigate) => (
        <ul>
          <li>
            <button type="button" onClick={onNavigate}>
              Motor
            </button>
          </li>
        </ul>
      ),
    });
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const menu = screen.getByRole('dialog', { name: 'Menú' });
    const products = within(menu).getByRole('link', { name: 'Productos' }).closest('li');
    expect(products).not.toBeNull();
    await userEvent.click(within(products as HTMLElement).getByRole('button', { name: 'Motor' }));
    expect(screen.queryByRole('dialog', { name: 'Menú' })).not.toBeInTheDocument();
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
