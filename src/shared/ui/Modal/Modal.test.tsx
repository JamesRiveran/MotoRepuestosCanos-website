import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

describe('Modal', () => {
  it('no se muestra cerrado', () => {
    render(
      <Modal open={false} onClose={() => {}} title="Aviso">
        Contenido
      </Modal>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('se anuncia con su título', () => {
    render(
      <Modal open onClose={() => {}} title="Antes de abrir WhatsApp">
        Contenido
      </Modal>,
    );
    expect(screen.getByRole('dialog', { name: 'Antes de abrir WhatsApp' })).toBeInTheDocument();
  });

  it('se cierra con Escape, con el botón y con clic fuera', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Aviso">
        Contenido
      </Modal>,
    );
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    await userEvent.click(screen.getByTestId('modal-overlay'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('no se cierra si no es descartable', async () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Verificando" dismissible={false}>
        Contenido
      </Modal>,
    );
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
  });

  it('al cambiar de paso (focusKey) mueve el foco al nuevo contenido', () => {
    const step = (key: string, action: string) => (
      <Modal open onClose={() => {}} title="Paso" dismissible={false} focusKey={key}>
        <button type="button" data-autofocus>
          {action}
        </button>
      </Modal>
    );
    const { rerender } = render(step('uno', 'Primero'));
    expect(screen.getByRole('button', { name: 'Primero' })).toHaveFocus();
    rerender(step('dos', 'Segundo'));
    expect(screen.getByRole('button', { name: 'Segundo' })).toHaveFocus();
  });
});
