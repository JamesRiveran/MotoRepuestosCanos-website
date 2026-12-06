import { Moon, Sun } from 'lucide-react';
import { cx, IconButton } from '@/shared/ui';
import { useTheme } from './useTheme';
import styles from './ThemeToggle.module.css';

export type ThemeToggleProps = {
  /** `icon` en el encabezado; `full` (con texto) en el menú móvil y la barra del panel. */
  variant?: 'icon' | 'full';
  className?: string;
};

/**
 * Cambia entre modo claro y oscuro. El nombre dice la acción («Cambiar a modo oscuro») y cambia
 * con el tema; no se combina con aria-pressed, que con un nombre cambiante se contradiría.
 */
export function ThemeToggle({ variant = 'icon', className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const label = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  const icon = theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />;

  if (variant === 'icon') {
    return <IconButton label={label} icon={icon} onClick={toggleTheme} className={className} />;
  }
  return (
    <button type="button" className={cx(styles.full, className)} onClick={toggleTheme}>
      <span aria-hidden="true" className={styles.icon}>
        {icon}
      </span>
      {label}
    </button>
  );
}
