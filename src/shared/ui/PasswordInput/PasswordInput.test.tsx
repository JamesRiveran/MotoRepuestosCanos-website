import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from './PasswordInput';

const field = () => screen.getByLabelText('Contraseña') as HTMLInputElement;
const showButton = () => screen.getByRole('button', { name: 'Mostrar contraseña' });

describe('PasswordInput', () => {
  it('empieza oculta y alterna el tipo, el nombre accesible y aria-pressed', async () => {
    render(<PasswordInput label="Contraseña" autoComplete="current-password" />);
    expect(field()).toHaveAttribute('type', 'password');
    expect(showButton()).toHaveAttribute('aria-pressed', 'false');
    expect(showButton()).toHaveAttribute('aria-controls', field().id);

    await userEvent.click(showButton());
    expect(field()).toHaveAttribute('type', 'text');
    const hide = screen.getByRole('button', { name: 'Ocultar contraseña' });
    expect(hide).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(hide);
    expect(field()).toHaveAttribute('type', 'password');
  });

  it('conserva autocomplete para los administradores de contraseñas', () => {
    render(<PasswordInput label="Contraseña" autoComplete="new-password" />);
    expect(field()).toHaveAttribute('autocomplete', 'new-password');
  });

  it('el botón no envía el formulario ni le quita el foco al campo', async () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <PasswordInput label="Contraseña" autoComplete="current-password" />
      </form>,
    );
    expect(showButton()).toHaveAttribute('type', 'button');
    await userEvent.type(field(), 'secreta');
    await userEvent.click(showButton());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(field()).toHaveFocus();
    expect(field().selectionStart).toBe(7);
  });

  it('se opera con el teclado', async () => {
    render(<PasswordInput label="Contraseña" autoComplete="current-password" />);
    await userEvent.tab();
    await userEvent.tab();
    expect(showButton()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(field()).toHaveAttribute('type', 'text');
    await userEvent.keyboard(' ');
    expect(field()).toHaveAttribute('type', 'password');
  });

  it('cada campo tiene su propio botón', async () => {
    render(
      <>
        <PasswordInput label="Nueva contraseña" autoComplete="new-password" />
        <PasswordInput label="Repite la contraseña" autoComplete="new-password" />
      </>,
    );
    const [first] = screen.getAllByRole('button', { name: 'Mostrar contraseña' });
    await userEvent.click(first!);
    expect(screen.getByLabelText('Nueva contraseña')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Repite la contraseña')).toHaveAttribute('type', 'password');
  });

  it('se vuelve a ocultar al enviar el formulario', async () => {
    render(
      <form onSubmit={(e) => e.preventDefault()}>
        <PasswordInput label="Contraseña" autoComplete="current-password" />
        <button type="submit">Ingresar</button>
      </form>,
    );
    await userEvent.click(showButton());
    expect(field()).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(field()).toHaveAttribute('type', 'password');
  });

  it('se vuelve a ocultar si cambia de paso (resetKey)', async () => {
    const { rerender } = render(
      <PasswordInput label="Contraseña" autoComplete="new-password" resetKey={1} />,
    );
    await userEvent.click(showButton());
    expect(field()).toHaveAttribute('type', 'text');
    rerender(<PasswordInput label="Contraseña" autoComplete="new-password" resetKey={2} />);
    expect(field()).toHaveAttribute('type', 'password');
  });

  it('pasa la referencia al campo (React Hook Form)', () => {
    const ref = vi.fn();
    render(<PasswordInput label="Contraseña" autoComplete="current-password" ref={ref} />);
    expect(ref).toHaveBeenCalledWith(field());
  });

  it('el botón queda desactivado con el campo', () => {
    render(<PasswordInput label="Contraseña" autoComplete="current-password" disabled />);
    expect(showButton()).toBeDisabled();
    fireEvent.click(showButton());
    expect(field()).toHaveAttribute('type', 'password');
  });
});
