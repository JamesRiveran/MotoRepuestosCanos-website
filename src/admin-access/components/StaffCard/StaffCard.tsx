import { MODULE_INFO, PANEL_MODULES, type PanelModule } from '@/admin-auth';
import { Badge, Button, Checkbox } from '@/shared/ui';
import { ACCESS_TEXTS, isViewLocked, toggleModule, type StaffMember } from '../../model';
import styles from './StaffCard.module.css';

export type StaffCardProps = {
  member: StaffMember;
  busy: boolean;
  onModules: (modules: PanelModule[]) => void;
  onToggleActive: () => void;
  onRemove: () => void;
};

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('es-CR', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );

/** Un empleado: estado, secciones que puede usar y acciones. */
export function StaffCard({ member, busy, onModules, onToggleActive, onRemove }: StaffCardProps) {
  const t = ACCESS_TEXTS;
  const locked = isViewLocked(member.modules);
  return (
    <article className={styles.card} aria-labelledby={`empleado-${member.userId}`}>
      <header className={styles.header}>
        <div>
          <h2 id={`empleado-${member.userId}`} className={styles.name}>
            {member.displayName}
          </h2>
          <p className={styles.email}>{member.email}</p>
          <p className={styles.meta}>
            {member.lastSignInAt
              ? t.status.lastSignIn(formatDate(member.lastSignInAt))
              : t.status.neverSignedIn}
          </p>
        </div>
        <div className={styles.badges}>
          <Badge tone={member.active ? 'success' : 'neutral'}>
            {member.active ? t.status.active : t.status.inactive}
          </Badge>
          {member.mustChangePassword && <Badge tone="warning">{t.status.mustChange}</Badge>}
        </div>
      </header>

      <fieldset className={styles.modules} disabled={busy}>
        <legend className={styles.legend}>{t.modulesLegend(member.displayName)}</legend>
        {PANEL_MODULES.map((module) => {
          const isLocked = module === 'productos.ver' && locked;
          return (
            <div key={module} className={styles.module}>
              <Checkbox
                label={MODULE_INFO[module].label}
                checked={member.modules.includes(module)}
                disabled={isLocked}
                onChange={(e) => onModules(toggleModule(member.modules, module, e.target.checked))}
              />
              <p className={styles.hint}>
                {isLocked ? t.viewLocked : MODULE_INFO[module].description}
              </p>
            </div>
          );
        })}
      </fieldset>

      <div className={styles.actions}>
        <Button variant="secondary" size="sm" onClick={onToggleActive} disabled={busy}>
          {member.active ? t.actions.deactivate : t.actions.reactivate}
        </Button>
        <Button variant="ghost" size="sm" onClick={onRemove} disabled={busy}>
          {t.actions.remove}
        </Button>
      </div>
    </article>
  );
}
