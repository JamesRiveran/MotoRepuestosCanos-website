import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { buildCategoryTree } from '../model';
import { getCategoryTree, getFacets, searchProducts } from '../services';
import { CatalogPage } from './CatalogPage';

vi.mock('../services', () => ({
  searchProducts: vi.fn(),
  getCategoryTree: vi.fn(),
  getFacets: vi.fn(),
}));

/** 40 etiquetas de la más usada a la menos: Yamaha es la 35, fuera de las 30 que se muestran. */
const manyTags = [
  ...Array.from({ length: 34 }, (_, i) => `marca-${String(i + 1).padStart(2, '0')}`),
  'Yamaha',
  'Montañera',
  'XR150',
  'xr',
  'SUZUKI',
  'zs',
];

const tree = buildCategoryTree([
  { id: 'motor', slug: 'motor', name: 'Motor', parentId: null, sortOrder: 1 },
]);

const renderAt = (route: string) =>
  renderWithProviders(<CatalogPage />, { route, path: '/productos' });
const location = () => screen.getByTestId('location').textContent;
const sidebar = () => screen.getByRole('complementary', { name: 'Filtros' });
const brandGroup = (container: HTMLElement) =>
  within(container).findByRole('group', { name: 'Marca o modelo' });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getCategoryTree).mockResolvedValue(tree);
  vi.mocked(getFacets).mockResolvedValue({ sizes: [], colors: [], tags: manyTags });
  vi.mocked(searchProducts).mockResolvedValue({ total: 0, items: [] });
});

describe('campo «Busca una marca o modelo» (v2.16)', () => {
  it('con el campo vacío muestra las 30 más usadas', async () => {
    renderAt('/productos?cat=motor');
    const group = await brandGroup(sidebar());
    expect(
      within(group).getByRole('searchbox', { name: 'Busca una marca o modelo' }),
    ).toBeVisible();
    expect(within(group).getAllByRole('checkbox')).toHaveLength(30);
    expect(within(group).queryByRole('checkbox', { name: 'Yamaha' })).not.toBeInTheDocument();
  });

  it('al escribir busca entre todas, sin tildes ni mayúsculas, y la casilla filtra', async () => {
    const user = userEvent.setup();
    renderAt('/productos?cat=motor');
    const group = await brandGroup(sidebar());
    const field = within(group).getByRole('searchbox', { name: 'Busca una marca o modelo' });

    await user.type(field, 'YAMAHÁ');
    expect(within(group).getAllByRole('checkbox')).toHaveLength(1);
    await user.click(within(group).getByRole('checkbox', { name: 'Yamaha' }));
    expect(location()).toBe('/productos?cat=motor&marca=Yamaha');

    await user.clear(field);
    await user.type(field, 'montanera');
    expect(within(group).getByRole('checkbox', { name: 'Montañera' })).toBeVisible();
  });

  it('las casillas marcadas siguen visibles aunque no coincidan', async () => {
    const user = userEvent.setup();
    renderAt('/productos?cat=motor&marca=SUZUKI');
    const group = await brandGroup(sidebar());
    await user.type(await within(group).findByRole('searchbox'), 'xr');
    const names = within(group)
      .getAllByRole('checkbox')
      .map((box) => box.closest('label')?.textContent);
    expect(names).toEqual(['XR150', 'xr', 'SUZUKI']);
    expect(within(group).getByRole('checkbox', { name: 'SUZUKI' })).toBeChecked();
  });

  it('sin coincidencias avisa en tuteo, en la sección o en el catálogo', async () => {
    const user = userEvent.setup();
    const { unmount } = renderAt('/productos?cat=motor');
    let group = await brandGroup(sidebar());
    await user.type(within(group).getByRole('searchbox'), 'honda');
    expect(within(group).getByRole('status')).toHaveTextContent(
      'No encontramos «honda» en esta sección. Prueba con otra palabra.',
    );
    expect(within(group).queryAllByRole('checkbox')).toHaveLength(0);
    unmount();

    renderAt('/productos');
    group = await brandGroup(sidebar());
    await user.type(within(group).getByRole('searchbox'), 'honda');
    expect(within(group).getByRole('status')).toHaveTextContent(
      'No encontramos «honda» en el catálogo. Prueba con otra palabra.',
    );
  });

  it('Escape borra el texto', async () => {
    const user = userEvent.setup();
    renderAt('/productos?cat=motor');
    const group = await brandGroup(sidebar());
    const field = within(group).getByRole('searchbox');
    await user.type(field, 'honda{Escape}');
    expect(field).toHaveValue('');
    expect(within(group).getAllByRole('checkbox')).toHaveLength(30);
  });

  it('con 8 etiquetas o menos no hay campo', async () => {
    vi.mocked(getFacets).mockResolvedValue({ sizes: [], colors: [], tags: manyTags.slice(0, 8) });
    renderAt('/productos?cat=motor');
    const group = await brandGroup(sidebar());
    expect(within(group).queryByRole('searchbox')).not.toBeInTheDocument();
    expect(within(group).queryByRole('status')).not.toBeInTheDocument();
    expect(within(group).getAllByRole('checkbox')).toHaveLength(8);
  });

  it('funciona igual en el panel de filtros del móvil; Escape con texto no lo cierra', async () => {
    const user = userEvent.setup();
    renderAt('/productos?cat=motor');
    await brandGroup(sidebar());
    await user.click(screen.getByRole('button', { name: /^Filtros/ }));
    const dialog = await screen.findByRole('dialog');
    const group = await brandGroup(dialog);
    const field = within(group).getByRole('searchbox', { name: 'Busca una marca o modelo' });
    await user.type(field, 'zs');
    expect(within(group).getByRole('checkbox', { name: 'zs' })).toBeVisible();

    await user.keyboard('{Escape}');
    expect(field).toHaveValue('');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
