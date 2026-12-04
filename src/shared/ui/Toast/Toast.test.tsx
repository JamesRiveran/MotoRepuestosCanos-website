import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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
});
