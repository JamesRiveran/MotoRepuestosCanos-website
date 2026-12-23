import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import type { CatalogProduct } from '../../model';
import { ProductCard } from './ProductCard';

const product: CatalogProduct = {
  id: '11111111-1111-4111-8111-111111111111',
  sku: 'A1',
  name: 'Casco de prueba',
  price: 10000,
  taxRate: 13,
  imageUrl: null,
  size: null,
  colors: [],
  createdAt: '2026-12-01T00:00:00Z',
};

/** View Transitions simuladas: ejecuta la actualización y cuenta las llamadas. */
function stubViewTransitions() {
  const start = vi.fn((update: () => unknown) => {
    void update();
    return { finished: Promise.resolve(), ready: Promise.resolve() };
  });
  Object.defineProperty(document, 'startViewTransition', { value: start, configurable: true });
  return start;
}

const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';

function stubUserAgent(userAgent: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
}

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce, media: query }));
}

describe('ProductCard: transición a la ficha (fase 5)', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    window.sessionStorage.clear();
  });

  it('sin View Transitions en el navegador, el enlace navega como siempre', () => {
    renderWithProviders(<ProductCard product={product} />, { route: '/productos' });
    fireEvent.click(screen.getByRole('link', { name: 'Casco de prueba' }));
    expect(screen.getByTestId('location')).toHaveTextContent(`/productos/${product.id}`);
  });

  it('con soporte, al tocar la tarjeta arranca la transición y navega dentro de ella', () => {
    const start = stubViewTransitions();
    stubReducedMotion(false);
    stubUserAgent(CHROME);
    renderWithProviders(<ProductCard product={product} />, { route: '/productos' });
    fireEvent.click(screen.getByRole('link', { name: 'Casco de prueba' }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('location')).toHaveTextContent(`/productos/${product.id}`);
  });

  it('con Ctrl (pestaña nueva) o con movimiento reducido, no hay transición', () => {
    const start = stubViewTransitions();
    stubUserAgent(CHROME);
    stubReducedMotion(true);
    renderWithProviders(<ProductCard product={product} />, { route: '/productos' });
    fireEvent.click(screen.getByRole('link', { name: 'Casco de prueba' }));
    stubReducedMotion(false);
    fireEvent.click(screen.getByRole('link', { name: 'Casco de prueba' }), { ctrlKey: true });
    expect(start).not.toHaveBeenCalled();
  });

  it('con motor WebKit (Safari, iPhone), no hay transición y el enlace navega igual', () => {
    const start = stubViewTransitions();
    stubReducedMotion(false);
    stubUserAgent(SAFARI_IPHONE);
    renderWithProviders(<ProductCard product={product} />, { route: '/productos' });
    fireEvent.click(screen.getByRole('link', { name: 'Casco de prueba' }));
    expect(start).not.toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent(`/productos/${product.id}`);
  });

  it('con motor WebKit y el interruptor ?transicion-webkit=1 de la pestaña, sí hay transición', () => {
    const start = stubViewTransitions();
    stubReducedMotion(false);
    stubUserAgent(SAFARI_IPHONE);
    window.sessionStorage.setItem('canos-transicion-webkit', '1');
    renderWithProviders(<ProductCard product={product} />, { route: '/productos' });
    fireEvent.click(screen.getByRole('link', { name: 'Casco de prueba' }));
    expect(start).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('location')).toHaveTextContent(`/productos/${product.id}`);
  });
});
