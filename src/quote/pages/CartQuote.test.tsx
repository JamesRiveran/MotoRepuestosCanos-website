import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CartPage, type CartLine } from '@/cart';
import { renderWithProviders } from '@/test/render';
import { getCurrentProducts } from '../services';
import { CartQuote } from './CartQuote';

vi.mock('../services', () => ({ getCurrentProducts: vi.fn() }));

const KEY = 'canos-cart-v1';
const bujia: CartLine = {
  productId: 'a',
  sku: '10458',
  name: 'Bujía NGK CR7HSA',
  price: 2475,
  taxRate: 13,
  imageUrl: null,
  quantity: 2,
};
const cable: CartLine = {
  productId: 'b',
  sku: '10811',
  name: 'Cable de acelerador',
  price: 1975,
  taxRate: 13,
  imageUrl: null,
  quantity: 1,
};
const asCurrent = (line: CartLine, price = line.price) => ({
  id: line.productId,
  sku: line.sku,
  name: line.name,
  price,
  taxRate: 13,
});

/** Carga el carrito como si viniera de otra pestaña (el store se vuelve a leer de localStorage). */
async function seedCart(lines: CartLine[]) {
  const value = JSON.stringify({ state: { lines }, version: 1 });
  window.localStorage.setItem(KEY, value);
  await act(async () => {
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: value }));
  });
}

const savedLines = () => JSON.parse(window.localStorage.getItem(KEY)!).state.lines as CartLine[];

async function renderCart(lines: CartLine[]) {
  await seedCart(lines);
  renderWithProviders(<CartPage quoteAction={<CartQuote />} />, { route: '/carrito' });
  await screen.findByRole('heading', { name: 'Tu lista de repuestos' });
}

const consult = () =>
  userEvent.click(screen.getByRole('button', { name: 'Consultar disponibilidad' }));
const whatsappText = (link: HTMLElement) =>
  decodeURIComponent(new URL(link.getAttribute('href')!).searchParams.get('text')!);

describe('consulta por WhatsApp desde el carrito', () => {
  beforeEach(() => {
    vi.mocked(getCurrentProducts).mockReset();
  });

  it('sin cambios: verifica, muestra las condiciones y abre WhatsApp con la lista (RF-19 a RF-21)', async () => {
    vi.mocked(getCurrentProducts).mockResolvedValue([asCurrent(bujia), asCurrent(cable)]);
    await renderCart([bujia, cable]);
    await consult();

    expect(getCurrentProducts).toHaveBeenCalledWith(['a', 'b']);
    const dialog = await screen.findByRole('dialog', { name: 'Antes de continuar' });
    expect(dialog).toHaveTextContent('no confirma disponibilidad');
    expect(dialog).toHaveTextContent('2 productos · 3 unidades');
    expect(dialog).toHaveTextContent('₡6.925');

    const link = within(dialog).getByRole('link', { name: 'Abrir WhatsApp' });
    expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/50600000000\?text=/);
    expect(link).toHaveAttribute('target', '_blank');
    const text = whatsappText(link);
    expect(text).toContain('1. Bujía NGK CR7HSA\n   SKU: 10458\n   Cantidad: 2');
    expect(text).toContain('Total estimado: ₡6.925');

    link.addEventListener('click', (event) => event.preventDefault());
    await userEvent.click(link);
    const opened = screen.getByRole('dialog', { name: 'Abrimos WhatsApp con tu mensaje' });
    expect(opened).toHaveTextContent('envíalo desde WhatsApp');
    expect(document.body).not.toHaveTextContent(/enviad[ao]|recibid[ao]/i);
    // El carrito se conserva
    expect(savedLines()).toHaveLength(2);
  });

  it('precio cambiado: actualiza el carrito, explica el cambio y pide confirmar (RF-33)', async () => {
    vi.mocked(getCurrentProducts).mockResolvedValue([asCurrent(bujia), asCurrent(cable, 2150)]);
    await renderCart([bujia, cable]);
    await consult();

    const dialog = await screen.findByRole('dialog', { name: 'Actualizamos tu carrito' });
    expect(dialog).toHaveTextContent('Cable de acelerador');
    expect(dialog).toHaveTextContent('Antes ₡1.975 → ahora ₡2.150');
    expect(dialog).toHaveTextContent('Nuevo total estimado: ₡7.100');
    expect(savedLines()[1]?.price).toBe(2150);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuar' }));
    const conditions = screen.getByRole('dialog', { name: 'Antes de continuar' });
    expect(
      whatsappText(within(conditions).getByRole('link', { name: 'Abrir WhatsApp' })),
    ).toContain('Precio unitario: ₡2.150');
  });

  it('pasó a exento con el mismo precio: lo explica y el mensaje lo indica (v2.15)', async () => {
    vi.mocked(getCurrentProducts).mockResolvedValue([
      asCurrent(bujia),
      { ...asCurrent(cable), taxRate: 0 },
    ]);
    await renderCart([bujia, cable]);
    await consult();

    const dialog = await screen.findByRole('dialog', { name: 'Actualizamos tu carrito' });
    expect(dialog).toHaveTextContent('Ahora es exento de IVA; el precio sigue en ₡1.975');
    expect(savedLines()[1]?.taxRate).toBe(0);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuar' }));
    const conditions = screen.getByRole('dialog', { name: 'Antes de continuar' });
    expect(
      whatsappText(within(conditions).getByRole('link', { name: 'Abrir WhatsApp' })),
    ).toContain('Precio unitario: ₡1.975 (exento de IVA)');
  });

  it('producto retirado por el administrador: se quita y se informa', async () => {
    vi.mocked(getCurrentProducts).mockResolvedValue([asCurrent(bujia)]);
    await renderCart([bujia, cable]);
    await consult();

    const dialog = await screen.findByRole('dialog', { name: 'Actualizamos tu carrito' });
    expect(dialog).toHaveTextContent('Ya no está en el catálogo; lo quitamos de tu carrito.');
    expect(savedLines().map((line) => line.productId)).toEqual(['a']);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revisar carrito' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('1 producto · 2 unidades')).toBeInTheDocument();
  });

  it('todos retirados: lo explica sin ofrecer continuar y al cerrar queda el carrito vacío', async () => {
    vi.mocked(getCurrentProducts).mockResolvedValue([]);
    await renderCart([bujia]);
    await consult();

    const dialog = await screen.findByRole('dialog', { name: 'Actualizamos tu carrito' });
    expect(dialog).toHaveTextContent('Ninguno de los productos sigue en el catálogo.');
    expect(within(dialog).queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Revisar carrito' }));
    expect(screen.getByRole('heading', { name: 'Tu carrito está vacío' })).toBeInTheDocument();
    expect(savedLines()).toEqual([]);
  });

  it('si no se puede verificar, no abre WhatsApp y permite reintentar', async () => {
    vi.mocked(getCurrentProducts)
      .mockRejectedValueOnce(new Error('sin red'))
      .mockResolvedValueOnce([asCurrent(bujia)]);
    await renderCart([bujia]);
    await consult();

    const error = await screen.findByRole('dialog', { name: 'No pudimos verificar los precios' });
    expect(within(error).queryByRole('link')).not.toBeInTheDocument();
    await userEvent.click(within(error).getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('dialog', { name: 'Antes de continuar' })).toBeInTheDocument();
  });
});
