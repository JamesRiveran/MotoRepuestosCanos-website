import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { AdminSessionProvider, resetAuthCallbackRedirect } from '../hooks';
import { AuthFailure, type AdminUser } from '../model';
import { AdminLoginPage } from './AdminLoginPage';
import { AuthCallbackRedirect } from './AuthCallbackRedirect';
import { RequireAdmin } from './RequireAdmin';
import { ResetPasswordPage } from './ResetPasswordPage';
import { SetPasswordPage } from './SetPasswordPage';

const services = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  subscribeToAuth: vi.fn(() => () => {}),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  updatePassword: vi.fn(),
  requestPasswordReset: vi.fn(),
  getAuthCallback: vi.fn(),
  consumeAuthCallbackSession: vi.fn(() => Promise.resolve()),
}));
vi.mock('../services', () => services);
// La redirección del correo importa estos dos archivos directamente (va en el paquete inicial)
vi.mock('../services/get-auth-callback', () => ({
  getAuthCallback: () => services.getAuthCallback(),
}));
vi.mock('../services/consume-auth-callback', () => ({
  consumeAuthCallbackSession: () => services.consumeAuthCallbackSession(),
}));

const admin: AdminUser = { id: 'u1', email: 'admin@ejemplo.com', isAdmin: true };
const plain: AdminUser = { id: 'u2', email: 'otra@ejemplo.com', isAdmin: false };

function withSession(ui: React.ReactElement, route: string) {
  return renderWithProviders(<AdminSessionProvider>{ui}</AdminSessionProvider>, { route });
}

beforeEach(() => {
  vi.clearAllMocks();
  services.getCurrentUser.mockResolvedValue(null);
  services.getAuthCallback.mockReturnValue(null);
  services.signOut.mockResolvedValue(undefined);
});

describe('RequireAdmin', () => {
  const guarded = (
    <RequireAdmin>
      <p>Panel privado</p>
    </RequireAdmin>
  );

  it('sin sesión lleva al ingreso', async () => {
    withSession(guarded, '/admin');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/admin/login'));
    expect(screen.queryByText('Panel privado')).not.toBeInTheDocument();
  });

  it('una cuenta sin rol ve «Acceso denegado» y puede salir', async () => {
    services.getCurrentUser.mockResolvedValue(plain);
    withSession(guarded, '/admin');
    expect(await screen.findByRole('heading', { name: 'Acceso denegado' })).toBeInTheDocument();
    expect(screen.getByText('otra@ejemplo.com')).toBeInTheDocument();
    expect(screen.queryByText('Panel privado')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salir' }));
    expect(services.signOut).toHaveBeenCalled();
  });

  it('un administrador ve el panel', async () => {
    services.getCurrentUser.mockResolvedValue(admin);
    withSession(guarded, '/admin');
    expect(await screen.findByText('Panel privado')).toBeInTheDocument();
  });
});

describe('AdminLoginPage', () => {
  async function fill(email: string, password: string) {
    await userEvent.type(await screen.findByLabelText('Correo electrónico'), email);
    await userEvent.type(screen.getByLabelText('Contraseña'), password);
    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
  }

  it('no ofrece registro', async () => {
    withSession(<AdminLoginPage />, '/admin/login');
    await screen.findByRole('heading', { name: 'Administración' });
    expect(screen.queryByText(/regístrate|crear cuenta/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveAttribute(
      'href',
      '/admin/recuperar-clave',
    );
  });

  it('valida los campos antes de enviar', async () => {
    withSession(<AdminLoginPage />, '/admin/login');
    await userEvent.click(await screen.findByRole('button', { name: 'Ingresar' }));
    expect(await screen.findByText('Escribe tu correo electrónico.')).toBeInTheDocument();
    expect(screen.getByText('Escribe tu contraseña.')).toBeInTheDocument();
    expect(services.signInWithPassword).not.toHaveBeenCalled();
  });

  it('muestra el error de credenciales', async () => {
    services.signInWithPassword.mockRejectedValue(new AuthFailure('invalid_credentials'));
    withSession(<AdminLoginPage />, '/admin/login');
    await fill('admin@ejemplo.com', 'mala');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Correo o contraseña incorrectos. Inténtalo de nuevo.',
    );
  });

  it('una cuenta sin rol recibe acceso denegado y no conserva la sesión', async () => {
    services.signInWithPassword.mockResolvedValue(plain);
    withSession(<AdminLoginPage />, '/admin/login');
    await fill('otra@ejemplo.com', 'clave-123');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Esta cuenta no tiene acceso al panel de administración.',
    );
    expect(services.signOut).toHaveBeenCalled();
  });

  it('un administrador entra al panel', async () => {
    services.signInWithPassword.mockResolvedValue(admin);
    withSession(<AdminLoginPage />, '/admin/login');
    await fill(' admin@ejemplo.com ', 'clave-123');
    expect(services.signInWithPassword).toHaveBeenCalledWith('admin@ejemplo.com', 'clave-123');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/admin$/));
    expect(services.signOut).not.toHaveBeenCalled();
  });

  it('con sesión de administrador va directo al panel', async () => {
    services.getCurrentUser.mockResolvedValue(admin);
    withSession(<AdminLoginPage />, '/admin/login');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/admin$/));
  });
});

describe('SetPasswordPage', () => {
  it('un enlace vencido ofrece pedir otro', async () => {
    services.getAuthCallback.mockReturnValue({ type: null, error: 'otp_expired' });
    withSession(<SetPasswordPage />, '/admin/definir-clave');
    expect(
      await screen.findByText('El enlace venció o ya se usó. Pide uno nuevo.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir un enlace nuevo' })).toBeInTheDocument();
  });

  it('sin sesión indica abrir el enlace del correo', async () => {
    withSession(<SetPasswordPage />, '/admin/definir-clave');
    expect(
      await screen.findByRole('heading', { name: 'El enlace no es válido' }),
    ).toBeInTheDocument();
  });

  it('desde una invitación crea la contraseña y entra al panel', async () => {
    services.getAuthCallback.mockReturnValue({ type: 'invite', error: null });
    services.getCurrentUser.mockResolvedValue({ ...admin, isAdmin: false });
    services.updatePassword.mockResolvedValue(admin);
    withSession(<SetPasswordPage />, '/admin/definir-clave');
    expect(await screen.findByRole('heading', { name: 'Crea tu contraseña' })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Nueva contraseña'), 'clave-segura');
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'clave-distinta');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(services.updatePassword).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText('Repite la contraseña'));
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'clave-segura');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
    expect(services.updatePassword).toHaveBeenCalledWith('clave-segura');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/admin$/));
  });

  it('una cuenta sin rol guarda la contraseña pero no entra', async () => {
    services.getCurrentUser.mockResolvedValue(plain);
    services.updatePassword.mockResolvedValue(plain);
    withSession(<SetPasswordPage />, '/admin/definir-clave');
    await userEvent.type(await screen.findByLabelText('Nueva contraseña'), 'clave-segura');
    await userEvent.type(screen.getByLabelText('Repite la contraseña'), 'clave-segura');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('no tiene acceso');
    expect(services.signOut).toHaveBeenCalled();
  });
});

describe('ResetPasswordPage', () => {
  it('confirma el envío sin revelar si la cuenta existe', async () => {
    services.requestPasswordReset.mockResolvedValue(undefined);
    renderWithProviders(<ResetPasswordPage />, { route: '/admin/recuperar-clave' });
    await userEvent.type(screen.getByLabelText('Correo electrónico'), 'admin@ejemplo.com');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    expect(
      await screen.findByText(/Si el correo pertenece a una cuenta de administrador/),
    ).toHaveAttribute('role', 'status');
    expect(services.requestPasswordReset).toHaveBeenCalledWith('admin@ejemplo.com');
  });
});

describe('AuthCallbackRedirect', () => {
  it('guarda la sesión del enlace y después lleva a definir la contraseña', async () => {
    resetAuthCallbackRedirect();
    services.getAuthCallback.mockReturnValue({ type: 'invite', error: null });
    renderWithProviders(<AuthCallbackRedirect />, { route: '/catalogo' });
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/admin/definir-clave'),
    );
    expect(services.consumeAuthCallbackSession).toHaveBeenCalledOnce();
  });

  it('sin enlace de correo no hace nada', () => {
    resetAuthCallbackRedirect();
    renderWithProviders(<AuthCallbackRedirect />, { route: '/catalogo' });
    expect(services.consumeAuthCallbackSession).not.toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent('/catalogo');
  });
});
