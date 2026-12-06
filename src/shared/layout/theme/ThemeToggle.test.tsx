import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY } from './theme';
import { ThemeToggle } from './ThemeToggle';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('ThemeToggle', () => {
  it('en modo claro ofrece cambiar a oscuro y lo aplica y guarda al pulsarlo', async () => {
    document.documentElement.dataset.theme = 'light';
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar a modo oscuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(screen.getByRole('button', { name: 'Cambiar a modo claro' })).toBeInTheDocument();
  });

  it('en modo oscuro ofrece cambiar a claro (versión con texto del menú móvil)', async () => {
    document.documentElement.dataset.theme = 'dark';
    render(<ThemeToggle variant="full" />);
    const button = screen.getByRole('button', { name: 'Cambiar a modo claro' });
    expect(button).toHaveTextContent('Cambiar a modo claro');
    await userEvent.click(button);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('dos botones (encabezado y menú) quedan sincronizados', async () => {
    document.documentElement.dataset.theme = 'light';
    render(
      <>
        <ThemeToggle />
        <ThemeToggle variant="full" />
      </>,
    );
    await userEvent.click(screen.getAllByRole('button', { name: 'Cambiar a modo oscuro' })[0]!);
    expect(screen.getAllByRole('button', { name: 'Cambiar a modo claro' })).toHaveLength(2);
  });

  it('respaldo: si localStorage falla, el tema cambia igual (solo no se recuerda)', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    document.documentElement.dataset.theme = 'light';
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar a modo oscuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
