import type { PanelModule } from '@/admin-auth';

/** Empleado tal como lo ve «Accesos». */
export type StaffMember = {
  userId: string;
  email: string;
  displayName: string;
  active: boolean;
  mustChangePassword: boolean;
  lastSignInAt: string | null;
  createdAt: string;
  modules: PanelModule[];
};

/** Cómo entra un empleado nuevo: por correo o con contraseña temporal (el administrador elige). */
export type StaffMode = 'invitacion' | 'temporal';

export type NewStaffValues = { displayName: string; email: string; mode: StaffMode };

export const DISPLAY_NAME_MAX = 80;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Errores del formulario de alta (null si todo está bien). */
export function validateNewStaff(
  values: NewStaffValues,
): Partial<Record<'displayName' | 'email', string>> | null {
  const errors: Partial<Record<'displayName' | 'email', string>> = {};
  const name = values.displayName.trim();
  if (!name) errors.displayName = 'Escribe el nombre.';
  else if (name.length > DISPLAY_NAME_MAX)
    errors.displayName = `Usa como máximo ${DISPLAY_NAME_MAX} caracteres.`;
  if (!EMAIL.test(values.email.trim())) errors.email = 'Escribe un correo válido.';
  return Object.keys(errors).length ? errors : null;
}

/**
 * Módulos después de marcar o desmarcar uno. D4: cualquier módulo necesita «Ver productos»; al
 * activar otro se agrega, y «Ver productos» no se puede quitar mientras haya otros.
 */
export function toggleModule(
  modules: readonly PanelModule[],
  module: PanelModule,
  on: boolean,
): PanelModule[] {
  const next = new Set(modules);
  if (on) {
    next.add(module);
    next.add('productos.ver');
  } else if (module !== 'productos.ver' || next.size === 1) {
    next.delete(module);
  }
  return [...next];
}

/** «Ver productos» no se puede quitar mientras haya otros módulos activos. */
export const isViewLocked = (modules: readonly PanelModule[]) =>
  modules.includes('productos.ver') && modules.length > 1;
