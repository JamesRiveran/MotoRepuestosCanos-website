import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EMPTY_FILTERS, type ActiveFilter } from '../../model';
import { ActiveFilters } from './ActiveFilters';

// El fundido de los chips espera al fin de la carga (useAfterLoad); aquí se decide a mano
const afterLoad = vi.hoisted(() => ({ ready: false }));
vi.mock('@/shared/layout/useAfterLoad', () => ({ useAfterLoad: () => afterLoad.ready }));

const chip = (key: string, label: string): ActiveFilter => ({
  key,
  label,
  without: EMPTY_FILTERS,
});

const entering = (label: string) =>
  screen.getByRole('button', { name: `Quitar filtro ${label}` }).closest('li')?.dataset.enter;

describe('ActiveFilters', () => {
  beforeEach(() => {
    afterLoad.ready = false;
  });

  it('los chips que ya estaban al entrar no se animan; uno nuevo después de la carga, sí', () => {
    const props = { onChange: vi.fn(), onClear: vi.fn() };
    const { rerender } = render(<ActiveFilters {...props} chips={[chip('cat', 'Cascos')]} />);
    expect(entering('Cascos')).toBeUndefined();

    afterLoad.ready = true;
    rerender(<ActiveFilters {...props} chips={[chip('cat', 'Cascos'), chip('t', 'LS2')]} />);
    expect(entering('Cascos')).toBeUndefined();
    expect(entering('LS2')).toBe('true');
  });
});
