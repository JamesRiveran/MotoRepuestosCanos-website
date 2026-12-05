import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { QuantityStepper } from './QuantityStepper';

function Controlled({ initial = 1, onChange = vi.fn() }) {
  const [value, setValue] = useState(initial);
  return (
    <QuantityStepper
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe('QuantityStepper', () => {
  it('sube y baja con los botones y no baja de 1', async () => {
    render(<Controlled />);
    const input = screen.getByRole('textbox', { name: 'Cantidad' });
    expect(screen.getByRole('button', { name: 'Disminuir cantidad' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad' }));
    expect(input).toHaveValue('2');
    await userEvent.click(screen.getByRole('button', { name: 'Disminuir cantidad' }));
    expect(input).toHaveValue('1');
  });

  it('acepta lo escrito si es un entero positivo y vuelve al último válido al salir', async () => {
    const onChange = vi.fn();
    render(<Controlled initial={3} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Cantidad' });

    await userEvent.clear(input);
    await userEvent.type(input, '12');
    expect(onChange).toHaveBeenLastCalledWith(12);

    await userEvent.clear(input);
    await userEvent.type(input, '0');
    await userEvent.tab();
    expect(input).toHaveValue('12');
    expect(onChange).not.toHaveBeenCalledWith(0);
  });

  it('ajusta al máximo de 999', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Cantidad' });
    await userEvent.clear(input);
    await userEvent.type(input, '5000');
    await userEvent.tab();
    expect(input).toHaveValue('999');
    expect(screen.getByRole('button', { name: 'Aumentar cantidad' })).toBeDisabled();
  });
});
