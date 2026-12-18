import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { StaffRequestError, type StaffMember } from '../model';
import { AdminAccessPage } from './AdminAccessPage';

const services = vi.hoisted(() => ({
  listStaff: vi.fn(),
  setStaffModules: vi.fn(),
  createStaff: vi.fn(),
  setStaffActive: vi.fn(),
  removeStaff: vi.fn(),
}));
vi.mock('../services', () => services);

const member = (patch: Partial<StaffMember> = {}): StaffMember => ({
  userId: 'e1',
  email: 'ana@ejemplo.com',
  displayName: 'Ana',
  active: true,
  mustChangePassword: false,
  lastSignInAt: null,
  createdAt: '2026-12-18T00:00:00Z',
  modules: ['productos.ver', 'fotos.editar'],
  ...patch,
});

beforeEach(() => {
  vi.clearAllMocks();
  services.listStaff.mockResolvedValue([member()]);
  services.setStaffModules.mockImplementation((_id: string, modules: string[]) =>
    Promise.resolve(modules),
  );
  services.setStaffActive.mockResolvedValue(undefined);
  services.removeStaff.mockResolvedValue(undefined);
});

const card = async () => screen.findByRole('article', { name: 'Ana' });

async function openAdd(values: { name: string; email: string; temporary?: boolean }) {
  renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
  await userEvent.click(await screen.findByRole('button', { name: 'Agregar empleado' }));
  const dialog = screen.getByRole('dialog', { name: 'Agregar empleado' });
  await userEvent.type(within(dialog).getByLabelText(/^Nombre/), values.name);
  await userEvent.type(within(dialog).getByLabelText(/^Correo/), values.email);
  if (values.temporary) await userEvent.click(within(dialog).getByLabelText(/Contraseña temporal/));
  return dialog;
}

describe('AdminAccessPage', () => {
  it('lista empleados con estado y secciones; «Ver productos» queda fija con otras', async () => {
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    const ana = await card();
    expect(within(ana).getByText('ana@ejemplo.com')).toBeInTheDocument();
    expect(within(ana).getByText('Activo')).toBeInTheDocument();
    expect(within(ana).getByText('Todavía no ha ingresado')).toBeInTheDocument();
    expect(within(ana).getByRole('checkbox', { name: 'Subir y editar fotos' })).toBeChecked();
    expect(within(ana).getByRole('checkbox', { name: 'Ver productos' })).toBeDisabled();
    expect(within(ana).getByText('Necesaria para las demás secciones.')).toBeInTheDocument();
  });

  it('marcar una sección la guarda en la base', async () => {
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    const ana = await card();
    await userEvent.click(within(ana).getByRole('checkbox', { name: 'Publicar y ocultar' }));
    expect(services.setStaffModules).toHaveBeenCalledWith('e1', [
      'productos.ver',
      'fotos.editar',
      'productos.publicar',
    ]);
    expect(await screen.findByText('Secciones actualizadas.')).toBeInTheDocument();
  });

  it('la casilla cambia al instante y vuelve atrás si la base rechaza el cambio', async () => {
    let reject: (error: unknown) => void = () => {};
    services.setStaffModules.mockImplementationOnce(
      () => new Promise((_resolve, fail) => (reject = fail)),
    );
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    const ana = await card();
    const publish = within(ana).getByRole('checkbox', { name: 'Publicar y ocultar' });
    await userEvent.click(publish);
    expect(publish).toBeChecked();
    reject(new StaffRequestError('solo_administrador'));
    expect(
      await screen.findByText('Solo el administrador puede cambiar los accesos.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(publish).not.toBeChecked());
  });

  it('sin empleados lo dice', async () => {
    services.listStaff.mockResolvedValue([]);
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    expect(await screen.findByText('Todavía no hay empleados.')).toBeInTheDocument();
  });

  it('alta por invitación: avisa que se envió el correo', async () => {
    services.createStaff.mockResolvedValue({ userId: 'n1', mode: 'invitacion' });
    const dialog = await openAdd({ name: ' Luis ', email: 'luis@ejemplo.com' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Agregar' }));
    expect(services.createStaff).toHaveBeenCalledWith({
      displayName: 'Luis',
      email: 'luis@ejemplo.com',
      mode: 'invitacion',
    });
    expect(await screen.findByText('Invitación enviada a luis@ejemplo.com.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('alta con contraseña temporal: la muestra una vez', async () => {
    services.createStaff.mockResolvedValue({
      userId: 'n1',
      mode: 'temporal',
      temporaryPassword: 'Abc-def-ghj-kmn',
    });
    const dialog = await openAdd({ name: 'Luis', email: 'luis@ejemplo.com', temporary: true });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Agregar' }));
    const shown = await screen.findByRole('dialog', { name: 'Contraseña temporal de Luis' });
    expect(within(shown).getByTestId('contrasena-temporal')).toHaveTextContent('Abc-def-ghj-kmn');
    expect(services.createStaff).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'temporal' }),
    );
    await userEvent.click(within(shown).getByRole('button', { name: 'Listo' }));
    expect(screen.queryByText('Abc-def-ghj-kmn')).not.toBeInTheDocument();
  });

  it('límite de correo: lo explica y ofrece pasar a contraseña temporal', async () => {
    services.createStaff.mockRejectedValueOnce(new StaffRequestError('limite_correo'));
    const dialog = await openAdd({ name: 'Luis', email: 'luis@ejemplo.com' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Agregar' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      /límite de envío de correos.*contraseña temporal/,
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Usar contraseña temporal' }));
    expect(within(dialog).getByLabelText(/Contraseña temporal/)).toBeChecked();
  });

  it('valida antes de enviar', async () => {
    const dialog = await openAdd({ name: ' ', email: 'no-es-correo' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Agregar' }));
    expect(within(dialog).getByText('Escribe un correo válido.')).toBeInTheDocument();
    expect(services.createStaff).not.toHaveBeenCalled();
  });

  it('desactivar pide confirmación; reactivar no', async () => {
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    await userEvent.click(within(await card()).getByRole('button', { name: 'Desactivar' }));
    const dialog = screen.getByRole('dialog', { name: '¿Desactivar a Ana?' });
    expect(services.setStaffActive).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, desactivar' }));
    expect(services.setStaffActive).toHaveBeenCalledWith('e1', false);
    expect(await screen.findByText('Acceso desactivado.')).toBeInTheDocument();
  });

  it('reactivar un empleado desactivado', async () => {
    services.listStaff.mockResolvedValue([member({ active: false })]);
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    const ana = await card();
    expect(within(ana).getByText('Desactivado')).toBeInTheDocument();
    await userEvent.click(within(ana).getByRole('button', { name: 'Reactivar' }));
    expect(services.setStaffActive).toHaveBeenCalledWith('e1', true);
  });

  it('retirar pide confirmación y borra la cuenta', async () => {
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    await userEvent.click(within(await card()).getByRole('button', { name: 'Retirar' }));
    const dialog = screen.getByRole('dialog', { name: '¿Retirar a Ana?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, retirar' }));
    expect(services.removeStaff).toHaveBeenCalledWith('e1');
    await waitFor(() => expect(services.listStaff).toHaveBeenCalledTimes(2));
  });

  it('si falla la carga, lo dice y permite reintentar', async () => {
    services.listStaff.mockRejectedValueOnce(new StaffRequestError('red'));
    renderWithProviders(<AdminAccessPage />, { route: '/admin/accesos' });
    expect(await screen.findByText('No se pudieron cargar los empleados.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await card()).toBeInTheDocument();
  });
});
