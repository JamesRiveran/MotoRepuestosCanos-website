export { AuthCallbackRedirect } from './pages/AuthCallbackRedirect';

/** Pantallas del panel y su proveedor de sesión, en carga diferida (fuera del paquete inicial). */
export const loadAdminScreens = () => import('./admin-screens');
