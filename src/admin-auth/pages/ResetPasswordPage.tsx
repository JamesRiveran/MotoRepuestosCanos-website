import { Link } from 'react-router';
import { routes } from '@/shared/config';
import { AuthCard } from '../components/AuthCard/AuthCard';
import { FormAlert } from '../components/FormAlert/FormAlert';
import { ResetRequestForm } from '../components/ResetRequestForm/ResetRequestForm';
import { useRequestPasswordReset } from '../hooks';
import { authErrorMessage } from '../model';

/** /admin/recuperar-clave: envía el enlace para definir una contraseña nueva. */
export function ResetPasswordPage() {
  const request = useRequestPasswordReset();

  return (
    <>
      <title>Recuperar contraseña · Motorepuestos Canos</title>
      <AuthCard
        title="Recuperar contraseña"
        lead="Te enviaremos un enlace para definir una contraseña nueva."
        footer={<Link to={routes.adminLogin}>Volver al ingreso</Link>}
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
