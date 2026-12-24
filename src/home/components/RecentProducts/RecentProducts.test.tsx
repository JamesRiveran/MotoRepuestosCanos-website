import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { RecentProducts } from './RecentProducts';

describe('RecentProducts (v2.24)', () => {
  it('mientras cargan, la sección ya ocupa su lugar con el título y el aviso aprobado', () => {
    renderWithProviders(<RecentProducts products={[]} isLoading catalogHref="/productos" />);
    expect(screen.getByRole('heading', { name: 'Recién agregados' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Cargando productos' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('sin productos y sin carga, no se muestra', () => {
    const { container } = renderWithProviders(
      <RecentProducts products={[]} catalogHref="/productos" />,
    );
    expect(container.querySelector('section')).toBeNull();
  });
});
