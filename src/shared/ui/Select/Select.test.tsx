import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

const options = [
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'name', label: 'Nombre' },
];

describe('Select', () => {
  it('muestra las opciones y notifica el cambio', async () => {
    const onChange = vi.fn();
    render(<Select label="Ordenar por" options={options} onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('Ordenar por'), 'name');
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByLabelText('Ordenar por')).toHaveValue('name');
  });

  it('incluye la opción vacía cuando hay placeholder', () => {
    render(<Select label="Categoría" options={options} placeholder="Todas" />);
    expect(screen.getByRole('option', { name: 'Todas' })).toHaveValue('');
  });
});
