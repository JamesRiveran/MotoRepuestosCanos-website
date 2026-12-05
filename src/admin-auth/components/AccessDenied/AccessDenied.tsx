import { ShieldX } from 'lucide-react';
import { routes } from '@/shared/config';
import { Button, ButtonLink, EmptyState } from '@/shared/ui';
import styles from './AccessDenied.module.css';

export type AccessDeniedProps = {
  email: string | null;
  onSignOut: () => void;
  signingOut: boolean;
};

/** Cuenta con sesión pero sin rol de administrador (RF-34). */
export function AccessDenied({ email, onSignOut, signingOut }: AccessDeniedProps) {
  return (
    <main id="contenido" className={styles.page}>
      <EmptyState
        icon={<ShieldX size={32} />}
        title="Acceso denegado"
        description={
          <>
            {email ? (
              <>
                La cuenta <strong>{email}</strong> no tiene acceso al panel de administración.
              </>
            ) : (
              'Esta cuenta no tiene acceso al panel de administración.'
            )}
          </>
        }
        action={
          <div className={styles.actions}>
            <Button onClick={onSignOut} loading={signingOut}>
              Salir
            </Button>
            <ButtonLink to={routes.home} variant="secondary">
              Ir al sitio
            </ButtonLink>
          </div>
        }
      />
    </main>
  );
}
