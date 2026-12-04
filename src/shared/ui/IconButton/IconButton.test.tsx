import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('expone el texto accesible', () => {
    render(<IconButton label="Buscar" icon={<svg />} />);
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeInTheDocument();
  });

  it('incluye el contador en el nombre accesible', () => {
    render(<IconButton label="Carrito" icon={<svg />} badge={3} />);
    expect(screen.getByRole('button', { name: 'Carrito (3)' })).toBeInTheDocument();
  });

  it('oculta el contador cuando es 0', () => {
    render(<IconButton label="Carrito" icon={<svg />} badge={0} />);
    expect(screen.getByRole('button', { name: 'Carrito' })).toBeInTheDocument();
  });
});
