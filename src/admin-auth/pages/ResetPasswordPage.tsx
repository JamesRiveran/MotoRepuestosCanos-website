import { routes } from '@/shared/config';
import { BackLink, BACK_TEXTS } from '@/shared/layout';
import { AuthCard } from '../components/AuthCard/AuthCard';
import { FormAlert } from '../components/FormAlert/FormAlert';
import { ResetRequestForm } from '../components/ResetRequestForm/ResetRequestForm';
import { useRequestPasswordReset } from '../hooks';
import { authErrorMessage } from '../model';

/** «Volver» de quien entró directo (RF-52): el ingreso al panel. */
const BACK_TO_LOGIN = { to: routes.adminLogin, label: `${BACK_TEXTS.back} al ingreso` };

/** /admin/recuperar-clave: envía el enlace para definir una contraseña nueva. */
export function ResetPasswordPage() {
  const request = useRequestPasswordReset();

  return (
    <>
      <title>Recuperar contraseña · Motorepuestos Canos</title>
      <AuthCard
        title="Recuperar contraseña"
        lead="Te enviaremos un enlace para definir una contraseña nueva."
        footer={<BackLink fallback={BACK_TO_LOGIN} />}
      >
        {request.isSuccess ? (
          <FormAlert tone="success">
            Si el correo pertenece a una cuenta de administrador, te enviamos el enlace. Revisa tu
            bandeja de entrada.
          </FormAlert>
        ) : (
          <ResetRequestForm
            submitting={request.isPending}
            error={request.isError ? authErrorMessage(request.error) : null}
            onSubmit={(values) => request.mutate(values)}
          />
        )}
      </AuthCard>
    </>
  );
}
