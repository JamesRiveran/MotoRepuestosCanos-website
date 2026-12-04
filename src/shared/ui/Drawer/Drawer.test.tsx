import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Drawer } from './Drawer';

describe('Drawer', () => {
  it('se muestra con su título y se cierra con Escape', async () => {
    const onClose = vi.fn();
    render(
      <Drawer open onClose={onClose} title="Menú" side="left">
        <a href="/productos">Productos</a>
      </Drawer>,
    );
    expect(screen.getByRole('dialog', { name: 'Menú' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('mueve el foco al primer elemento enfocable', () => {
    render(
      <Drawer open onClose={() => {}} title="Filtros">
        <button type="button">Aplicar</button>
      </Drawer>,
    );
    // El primer enfocable es el botón Cerrar del encabezado
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus();
  });
});
