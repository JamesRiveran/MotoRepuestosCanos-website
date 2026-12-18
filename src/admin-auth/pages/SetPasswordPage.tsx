import { useLocation, useNavigate } from 'react-router';
import { routes } from '@/shared/config';
import { ButtonLink } from '@/shared/ui';
import { AuthCard } from '../components/AuthCard/AuthCard';
import { FormAlert } from '../components/FormAlert/FormAlert';
import { NewPasswordForm } from '../components/NewPasswordForm/NewPasswordForm';
import { SessionLoading } from '../components/SessionLoading/SessionLoading';
import { useAdminSession, useAuthCallback, useSetPassword } from '../hooks';
import { AuthFailure, authErrorMessage, PANEL_TEXTS } from '../model';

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

/** ¿Llegó aquí obligado a cambiar la contraseña temporal (lo manda `RequirePanel`)? */
function useForced(): boolean {
  const state = useLocation().state as { forced?: unknown } | null;
  return state?.forced === true;
}

/**
 * /admin/definir-clave: destino de los correos de invitación y de recuperación (RF-35), y del
 * empleado que entró con contraseña temporal (v2.14). Aquí se elige la contraseña y se entra.
 */
export function SetPasswordPage() {
  const session = useAdminSession();
  const callback = useAuthCallback();
  const setPassword = useSetPassword();
  const navigate = useNavigate();
  const forced = useForced();

  if (callback?.error)
    return <InvalidLink message={authErrorMessage(new AuthFailure(callback.error))} />;
  if (session.status === 'loading') return <SessionLoading />;

  if (setPassword.data && !setPassword.data.role) {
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
  const account = session.user.email ? `Cuenta: ${session.user.email}` : '';
  return (
    <>
      <title>{PAGE_TITLE}</title>
      <AuthCard
        title={
          forced
            ? PANEL_TEXTS.forcedPassword.title
            : isInvite
              ? 'Crea tu contraseña'
              : 'Define tu nueva contraseña'
        }
        lead={
          forced ? `${PANEL_TEXTS.forcedPassword.lead} ${account}`.trim() : account || undefined
        }
      >
        <NewPasswordForm
          submitting={setPassword.isPending}
          error={setPassword.isError ? authErrorMessage(setPassword.error) : null}
          onSubmit={(values) =>
            setPassword.mutate(values, {
              onSuccess: (user) => user.role && navigate(routes.admin, { replace: true }),
            })
          }
        />
      </AuthCard>
    </>
  );
}
