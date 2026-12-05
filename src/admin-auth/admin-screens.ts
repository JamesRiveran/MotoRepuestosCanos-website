/**
 * Pantallas del panel. Se descargan solo al entrar a /admin (`loadAdminScreens()` en index.ts):
 * con ellas vienen los formularios (React Hook Form) que el sitio público no necesita.
 */
export { AdminSessionRoute, ProtectedShell } from './pages/AdminRoutes';
export { AdminLoginPage } from './pages/AdminLoginPage';
export { ResetPasswordPage } from './pages/ResetPasswordPage';
export { SetPasswordPage } from './pages/SetPasswordPage';
