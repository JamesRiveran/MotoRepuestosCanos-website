import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { EMPTY_FILTERS } from '../../model/catalog-filters';
import { CategoryNav } from './CategoryNav';

describe('CategoryNav mientras llega el árbol (v2.24)', () => {
  it('muestra el título, «Todos los productos» y filas skeleton, con aria-busy', () => {
    const { container } = renderWithProviders(
      <CategoryNav tree={[]} path={[]} filters={EMPTY_FILTERS} loading="visible" />,
    );
    const nav = screen.getByRole('navigation', { name: 'Categoría' });
    expect(nav).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('link', { name: 'Todos los productos' })).toBeInTheDocument();
    expect(container.querySelectorAll('ul[aria-hidden="true"] li')).toHaveLength(8);
  });

  it('sin carga, ni aria-busy ni filas skeleton', () => {
    const { container } = renderWithProviders(
      <CategoryNav tree={[]} path={[]} filters={EMPTY_FILTERS} />,
    );
    expect(screen.getByRole('navigation', { name: 'Categoría' })).not.toHaveAttribute('aria-busy');
    expect(container.querySelector('ul[aria-hidden="true"]')).toBeNull();
  });
});
