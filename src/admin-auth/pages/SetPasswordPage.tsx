import { useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { ButtonLink } from '@/shared/ui';
import { AuthCard } from '../components/AuthCard/AuthCard';
import { FormAlert } from '../components/FormAlert/FormAlert';
import { NewPasswordForm } from '../components/NewPasswordForm/NewPasswordForm';
import { SessionLoading } from '../components/SessionLoading/SessionLoading';
import { useAdminSession, useAuthCallback, useSetPassword } from '../hooks';
import { AuthFailure, authErrorMessage } from '../model';

const PAGE_TITLE = 'Contraseña · Motorepuestos Canos';

function InvalidLink({ message }: { message: string }) {
  return (
    <>
      <title>{PAGE_TITLE}</title>
      <AuthCard title="El enlace no es válido" lead={message}>
        <ButtonLink to={routes.adminResetPassword} size="lg" fullWidth>
          Pedir un enlace nuevo
        </ButtonLink>
      </AuthCard>
    </>
  );
}

/**
 * /admin/definir-clave: destino de los correos de invitación y de recuperación (RF-35).
 * El enlace abre una sesión; aquí se elige la contraseña y se entra al panel.
 */
export function SetPasswordPage() {
  const session = useAdminSession();
  const callback = useAuthCallback();
  const setPassword = useSetPassword();
  const navigate = useNavigate();

  if (callback?.error)
    return <InvalidLink message={authErrorMessage(new AuthFailure(callback.error))} />;
  if (session.status === 'loading') return <SessionLoading />;

  if (setPassword.data && !setPassword.data.isAdmin) {
    return (
      <>
        <title>{PAGE_TITLE}</title>
        <AuthCard title="Contraseña guardada">
          <FormAlert tone="error">
            Esta cuenta no tiene acceso al panel de administración.
          </FormAlert>
        </AuthCard>
      </>
    );
  }
  if (session.status === 'signed-out') {
    return <InvalidLink message="Abre el enlace del correo de invitación o pide uno nuevo." />;
  }

  const isInvite = callback?.type === 'invite';
  return (
    <>
      <title>{PAGE_TITLE}</title>
      <AuthCard
        title={isInvite ? 'Crea tu contraseña' : 'Define tu nueva contraseña'}
        lead={session.user.email ? `Cuenta: ${session.user.email}` : undefined}
      >
        <NewPasswordForm
          submitting={setPassword.isPending}
          error={setPassword.isError ? authErrorMessage(setPassword.error) : null}
          onSubmit={(values) =>
            setPassword.mutate(values, {
              onSuccess: (user) => user.isAdmin && navigate(routes.admin, { replace: true }),
            })
          }
        />
      </AuthCard>
    </>
  );
}
