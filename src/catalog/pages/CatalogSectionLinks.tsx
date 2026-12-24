import { Link } from 'react-router';
import { useCategoryTree } from '../hooks';
import { catalogHref } from '../model';
import styles from './CatalogSectionLinks.module.css';

export type CatalogSectionLinksProps = {
  /** Al elegir una sección (el menú del celular se cierra). */
  onNavigate?: () => void;
};

/**
 * Enlaces a las secciones del catálogo para el pie (RF-50) y el menú del celular (AV4). Mientras
 * cargan, nada.
 */
export function CatalogSectionLinks({ onNavigate }: CatalogSectionLinksProps = {}) {
  const { data: tree } = useCategoryTree();
  if (!tree || tree.length === 0) return null;

  return (
    <ul className={styles.list}>
      {tree.map((section) => (
        <li key={section.id}>
          <Link to={catalogHref({ cat: section.slug })} onClick={onNavigate}>
            {section.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
