import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { CART_CONDITIONS, type CartProduct } from '../model';
import { useCartStore } from '../store';
import { CartPage } from './CartPage';

const product = (productId: string, name: string, price: number): CartProduct => ({
  productId,
  sku: productId.toUpperCase(),
  name,
  price,
  taxRate: 13,
  imageUrl: null,
});

const renderCart = () => renderWithProviders(<CartPage />, { route: '/carrito' });

describe('CartPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useCartStore.setState({ lines: [] });
  });

  it('vacío: no ofrece consultar e invita a explorar (RF-18)', () => {
    renderCart();
    expect(screen.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explorar productos' })).toHaveAttribute(
      'href',
      '/productos',
    );
    expect(screen.queryByText('Total estimado')).not.toBeInTheDocument();
  });

  it('muestra líneas, precios unitarios, subtotales, total y la leyenda (RF-14)', () => {
    const cart = useCartStore.getState();
    cart.add(product('p1', 'Bujía NGK CR7HSA', 2475), 2);
    cart.add(product('p2', 'Cable de acelerador', 1975));
    cart.add({ ...product('p3', 'Filtro de aire', 2375), taxRate: 0 });
    renderCart();

    const lines = within(
      screen.getByRole('list', { name: 'Productos en el carrito' }),
    ).getAllByRole('listitem');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toHaveTextContent('SKU P1 · ₡2.475 c/u · IVA incluido');
    // v2.21: el exento no lleva nota de IVA (ni el « · » que la separa)
    expect(lines[2]).toHaveTextContent(/SKU P3 · ₡2\.375 c\/u(?! ·)/);
    expect(lines[2]).not.toHaveTextContent(/IVA|exento/i);
    expect(lines[0]).toHaveTextContent('Subtotal: ₡4.950');
    // El stock no se muestra al cliente de ninguna forma
    expect(screen.queryByText(/existencias|agotado/i)).not.toBeInTheDocument();
    expect(screen.getByText('3 productos · 4 unidades')).toBeInTheDocument();
    expect(screen.getByText('Precios finales')).toBeInTheDocument();
    expect(screen.getByText('₡9.300')).toBeInTheDocument();
    expect(screen.getByText(CART_CONDITIONS)).toBeInTheDocument();
    // v2.21: la leyenda ya no dice que cada producto indica si está exento
    expect(CART_CONDITIONS).toContain('Precios finales en colones. Esta consulta');
    expect(screen.queryByText(/exento/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Seguir explorando' })).toHaveAttribute(
      'href',
      '/productos',
    );
  });

  it('cambiar la cantidad recalcula subtotal y total (RF-12)', async () => {
    useCartStore.getState().add(product('p1', 'Bujía', 2475));
    renderCart();

    await userEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
    expect(screen.getByText('Subtotal:').parentElement).toHaveTextContent('₡4.950');

    const input = screen.getByRole('textbox', { name: 'Cantidad de Bujía' });
    await userEvent.clear(input);
    await userEvent.type(input, '10');
    expect(screen.getByText('1 producto · 10 unidades')).toBeInTheDocument();
    expect(screen.getAllByText('₡24.750')).toHaveLength(2);
  });

  it('quitar un producto recalcula el total y, si era el último, muestra el vacío (RF-13)', async () => {
    const cart = useCartStore.getState();
    cart.add(product('p1', 'Bujía', 2475));
    cart.add(product('p2', 'Filtro', 2375));
    renderCart();

    await userEvent.click(screen.getByRole('button', { name: 'Quitar Bujía del carrito' }));
    expect(screen.getByText('1 producto · 1 unidad')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Quitar Filtro del carrito' }));
    expect(screen.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem('canos-cart-v1')!).state.lines).toEqual([]);
  });
});
