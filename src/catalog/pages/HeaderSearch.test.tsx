import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { buildCategoryTree } from '../model';
import { getCategoryTree, getFacets, searchProducts } from '../services';
import { HeaderSearch } from './HeaderSearch';

vi.mock('../services', () => ({
  searchProducts: vi.fn(),
  getCategoryTree: vi.fn(),
  getFacets: vi.fn(),
}));

const onClose = vi.fn();
const renderSearch = () => renderWithProviders(<HeaderSearch open onClose={onClose} />);

beforeEach(() => {
  onClose.mockReset();
  vi.mocked(getCategoryTree).mockResolvedValue(
    buildCategoryTree([
      { id: 'e', slug: 'electrico', name: 'Eléctrico', parentId: null, sortOrder: 2 },
    ]),
  );
  vi.mocked(getFacets).mockResolvedValue({ sizes: [], colors: [], tags: ['NGK', 'VINI'] });
  vi.mocked(searchProducts).mockResolvedValue({
    total: 7,
    items: [
      {
        id: 'p1',
        sku: '10458',
        name: 'Bujía NGK CR7HSA',
        price: 2475,
        imageUrl: null,
        stockStatus: 'disponible',
        size: null,
        colors: [],
        createdAt: '2026-12-01T00:00:00Z',
      },
    ],
  });
});

describe('HeaderSearch (RF-46)', () => {
  it('abre con el foco en el campo y ofrece sugerencias frecuentes', async () => {
    renderSearch();
    expect(screen.getByRole('searchbox', { name: 'Buscar productos' })).toHaveFocus();
    expect(await screen.findByRole('button', { name: 'NGK' })).toBeInTheDocument();
    expect(searchProducts).not.toHaveBeenCalled();
  });

  it('muestra resultados inmediatos filtrados por sección y enlaza a todos', async () => {
    const user = userEvent.setup();
    renderSearch();
    await screen.findByRole('option', { name: 'Eléctrico' });
    await user.selectOptions(screen.getByRole('combobox', { name: 'En' }), 'electrico');
    await user.type(screen.getByRole('searchbox', { name: 'Buscar productos' }), 'bujia');

    const result = await screen.findByRole('link', { name: /Bujía NGK CR7HSA/ });
    expect(result).toHaveAttribute('href', '/productos/p1');
    expect(searchProducts).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'bujia', cat: 'electrico', pageSize: 6 }),
    );
    expect(screen.getByRole('link', { name: 'Ver los 7 productos' })).toHaveAttribute(
      'href',
      '/productos?q=bujia&cat=electrico',
    );
  });

  it('una sugerencia llena el campo y Enter lleva al catálogo', async () => {
    const user = userEvent.setup();
    renderSearch();
    await user.click(await screen.findByRole('button', { name: 'VINI' }));
    expect(screen.getByRole('searchbox', { name: 'Buscar productos' })).toHaveValue('VINI');
    await user.keyboard('{Enter}');
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByTestId('location').textContent).toBe('/productos?q=VINI');
  });

  it('informa cuando no hay resultados', async () => {
    const user = userEvent.setup();
    vi.mocked(searchProducts).mockResolvedValue({ total: 0, items: [] });
    renderSearch();
    await user.type(screen.getByRole('searchbox', { name: 'Buscar productos' }), 'xyz');
    expect(await screen.findByText(/Sin resultados para «xyz»/)).toBeInTheDocument();
  });
});
