import type { PanelAccess, PanelModule } from '@/admin-auth';

/*
 * Accesos del panel en las pruebas de pantallas que usan `usePanelAccess` fuera de RequirePanel.
 * Uso:
 *   vi.mock('@/admin-auth', async (importOriginal) =>
 *     withTestPanelAccess(await importOriginal<typeof AdminAuthModule>()));
 * y en cada prueba `setTestPanelAccess('admin')` o `setTestPanelAccess(['productos.ver', ...])`.
 */
const ALL: PanelModule[] = [
  'productos.ver',
  'existencias.ver',
  'productos.editar',
  'fotos.editar',
  'productos.publicar',
  'productos.eliminar',
];

let current: PanelAccess = { role: 'admin', modules: new Set(ALL) };

export function setTestPanelAccess(access: 'admin' | PanelModule[]) {
  current =
    access === 'admin'
      ? { role: 'admin', modules: new Set(ALL) }
      : { role: 'employee', modules: new Set(access) };
}

export function withTestPanelAccess<T extends object>(original: T): T {
  return { ...original, usePanelAccess: () => current };
}
