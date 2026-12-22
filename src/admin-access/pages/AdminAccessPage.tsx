import { UserPlus, Users } from 'lucide-react';
import { useState } from 'react';
import { routes } from '@/shared/config';
import { backTo, BackLink } from '@/shared/layout';
import { Button, EmptyState, Spinner, useToast } from '@/shared/ui';
import { AddStaffDialog } from '../components/AddStaffDialog/AddStaffDialog';
import { ConfirmStaffDialog } from '../components/ConfirmStaffDialog/ConfirmStaffDialog';
import { StaffCard } from '../components/StaffCard/StaffCard';
import { TemporaryPasswordDialog } from '../components/TemporaryPasswordDialog/TemporaryPasswordDialog';
import { useCreateStaff, useStaff, useStaffChanges } from '../hooks';
import {
  ACCESS_TEXTS,
  staffErrorMessage,
  suggestsTemporary,
  type NewStaffValues,
  type StaffMember,
} from '../model';
import styles from './AdminAccessPage.module.css';

/** «Volver» de quien entró directo (RF-52): el listado del panel. */
const BACK_TO_LIST = backTo('productos', routes.admin);

type Pending = { kind: 'deactivate' | 'remove'; member: StaffMember };

/** /admin/accesos: empleados y sus secciones del panel (solo administrador, v2.14). */
export function AdminAccessPage() {
  const t = ACCESS_TEXTS;
  const staff = useStaff();
  const create = useCreateStaff();
  const changes = useStaffChanges();
  const { showToast } = useToast();
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState<{ displayName: string; password: string } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const busyId =
    (changes.modules.isPending && changes.modules.variables?.userId) ||
    (changes.active.isPending && changes.active.variables?.userId) ||
    (changes.remove.isPending && changes.remove.variables) ||
    null;

  const add = (values: NewStaffValues) =>
    create.mutate(values, {
      onSuccess: (result) => {
        setAdding(false);
        create.reset();
        if (result.temporaryPassword) {
          setCreated({
            displayName: values.displayName.trim(),
            password: result.temporaryPassword,
          });
        } else {
          showToast({ tone: 'success', message: t.invited(values.email.trim()) });
        }
      },
    });
  const confirm = () => {
    if (!pending) return;
    const { userId } = pending.member;
    const done = { onSettled: () => setPending(null) };
    if (pending.kind === 'remove') changes.remove.mutate(userId, done);
    else changes.active.mutate({ userId, active: false }, done);
  };

  return (
    <>
      <title>Accesos · Motorepuestos Canos</title>
      <div className={`container ${styles.page}`}>
        <BackLink fallback={BACK_TO_LIST} className={styles.back} />
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>{t.title}</h1>
            <p className={styles.lead}>{t.lead}</p>
          </div>
          <Button
            size="lg"
            leftIcon={<UserPlus size={18} aria-hidden="true" />}
            onClick={() => setAdding(true)}
          >
            {t.add}
          </Button>
        </header>

        {staff.isError ? (
          <EmptyState
            title={t.loadError}
            description={staffErrorMessage(staff.error)}
            action={<Button onClick={() => staff.refetch()}>{t.retry}</Button>}
          />
        ) : !staff.data ? (
          <div className={styles.loading}>
            <Spinner size="lg" label="Cargando empleados" />
          </div>
        ) : staff.data.length === 0 ? (
          <EmptyState icon={<Users size={32} />} title={t.empty} />
        ) : (
          <div className={styles.list}>
            {staff.data.map((member) => (
              <StaffCard
                key={member.userId}
                member={member}
                busy={busyId === member.userId}
                onModules={(modules) => changes.modules.mutate({ userId: member.userId, modules })}
                onToggleActive={() =>
                  member.active
                    ? setPending({ kind: 'deactivate', member })
                    : changes.active.mutate({ userId: member.userId, active: true })
                }
                onRemove={() => setPending({ kind: 'remove', member })}
              />
            ))}
          </div>
        )}
      </div>

      <AddStaffDialog
        open={adding}
        submitting={create.isPending}
        error={create.isError ? staffErrorMessage(create.error) : null}
        suggestTemporary={suggestsTemporary(create.error)}
        onSubmit={add}
        onClose={() => {
          setAdding(false);
          create.reset();
        }}
      />
      <TemporaryPasswordDialog created={created} onClose={() => setCreated(null)} />
      <ConfirmStaffDialog
        request={pending && { kind: pending.kind, displayName: pending.member.displayName }}
        busy={changes.active.isPending || changes.remove.isPending}
        onCancel={() => setPending(null)}
        onConfirm={confirm}
      />
    </>
  );
}
