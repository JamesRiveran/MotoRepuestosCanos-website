import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from './ToastProvider';
import { useToast } from './useToast';

function Trigger() {
  const { showToast } = useToast();
  return (
    <button
      type="button"
      onClick={() => showToast({ message: 'Agregado al carrito', tone: 'success' })}
    >
      Agregar
    </button>
  );
}

describe('Toast', () => {
  it('muestra la notificación y permite cerrarla', async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Agregar' }));
    expect(screen.getByRole('status')).toHaveTextContent('Agregado al carrito');
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar notificación' }));
    expect(screen.queryByText('Agregado al carrito')).not.toBeInTheDocument();
  });

  it('ejecuta la acción del aviso y lo cierra', async () => {
    const onClick = vi.fn();
    function WithAction() {
      const { showToast } = useToast();
      return (
        <button
          type="button"
          onClick={() => showToast({ message: 'Listo', action: { label: 'Ver carrito', onClick } })}
        >
          Mostrar
        </button>
      );
    }
    render(
      <ToastProvider>
        <WithAction />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ver carrito' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.queryByText('Listo')).not.toBeInTheDocument();
  });

  it('un aviso con la misma clave reemplaza al anterior', async () => {
    function Repeat() {
      const { showToast } = useToast();
      return (
        <button type="button" onClick={() => showToast({ message: 'Agregado', key: 'k' })}>
          Repetir
        </button>
      );
    }
    render(
      <ToastProvider>
        <Repeat />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Repetir' }));
    await userEvent.click(screen.getByRole('button', { name: 'Repetir' }));
    expect(screen.getAllByText('Agregado')).toHaveLength(1);
  });
});
