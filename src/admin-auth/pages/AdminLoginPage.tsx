import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { AuthCard } from '../components/AuthCard/AuthCard';
import { LoginForm } from '../components/LoginForm/LoginForm';
import { SessionLoading } from '../components/SessionLoading/SessionLoading';
import { useAdminSession, useSignIn } from '../hooks';
import { authErrorMessage } from '../model';

const NO_ACCESS = 'Esta cuenta no tiene acceso al panel de administración.';

/** Destino tras ingresar: la página protegida que se quería abrir, o el panel. */
function useReturnPath(): string {
  const state = useLocation().state as { from?: unknown } | null;
  const from = typeof state?.from === 'string' ? state.from : '';
  return from.startsWith(routes.admin) ? from : routes.admin;
}

/** /admin/login: correo y contraseña (RF-22, RF-34). Sin registro público (RF-35). */
export function AdminLoginPage() {
  const session = useAdminSession();
  const signIn = useSignIn();
  const navigate = useNavigate();
  const returnPath = useReturnPath();

  if (session.status === 'loading') return <SessionLoading />;
  if (session.status === 'signed-in' && session.user.isAdmin) {
    return <Navigate to={returnPath} replace />;
  }

  const error = signIn.isError
    ? authErrorMessage(signIn.error)
    : signIn.data && !signIn.data.isAdmin
      ? NO_ACCESS
      : null;

  return (
    <>
      <title>Ingreso de administradores · Motorepuestos Canos</title>
      <AuthCard
        title="Administración"
        lead="Ingresa con la cuenta a la que fuiste invitado."
        footer={
          <>
            Acceso solo por invitación.{' '}
            <Link to={routes.adminResetPassword}>¿Olvidaste tu contraseña?</Link>
          </>
        }
      >
        <LoginForm
          submitting={signIn.isPending}
          error={error}
          onSubmit={(values) =>
            signIn.mutate(values, {
              onSuccess: (user) => user.isAdmin && navigate(returnPath, { replace: true }),
            })
          }
        />
      </AuthCard>
    </>
  );
}
