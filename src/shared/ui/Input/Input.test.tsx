import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Input } from './Input';

describe('Input', () => {
  it('asocia la etiqueta con el campo', () => {
    render(<Input label="SKU" />);
    expect(screen.getByLabelText('SKU')).toBeInTheDocument();
  });

  it('muestra el error y marca el campo como inválido', () => {
    render(<Input label="Precio" error="El precio debe ser mayor que cero" />);
    const input = screen.getByLabelText('Precio');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('El precio debe ser mayor que cero');
  });

  it('muestra la ayuda cuando no hay error', () => {
    render(<Input label="Stock" hint="Admite decimales y negativos" />);
    expect(screen.getByLabelText('Stock')).toHaveAccessibleDescription(
      'Admite decimales y negativos',
    );
  });
});
