import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('se marca al hacer clic en la etiqueta', async () => {
    render(<Checkbox label="Talla M" />);
    await userEvent.click(screen.getByText('Talla M'));
    expect(screen.getByRole('checkbox', { name: 'Talla M' })).toBeChecked();
  });
});
