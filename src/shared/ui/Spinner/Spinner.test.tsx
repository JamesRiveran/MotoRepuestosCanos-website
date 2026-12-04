import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Spinner } from './Spinner';

describe('Spinner', () => {
  it('anuncia la carga', () => {
    render(<Spinner label="Cargando productos" />);
    expect(screen.getByRole('status')).toHaveTextContent('Cargando productos');
  });

  it('es decorativo con etiqueta vacía', () => {
    render(<Spinner label="" />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
