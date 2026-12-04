import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('ejecuta onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Agregar</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('es de tipo button por defecto para no enviar formularios', () => {
    render(<Button>Agregar</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('en carga queda deshabilitado y lo anuncia', () => {
    render(<Button loading>Guardar</Button>);
    const button = screen.getByRole('button', { name: /Guardar/ });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});
