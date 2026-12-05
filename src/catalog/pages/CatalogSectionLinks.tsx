import { Link } from 'react-router';
import { useCategoryTree } from '../hooks';
import { catalogHref } from '../model';
import styles from './CatalogSectionLinks.module.css';

/** Enlaces a las secciones del catálogo para el pie de página (RF-50). Mientras cargan, nada. */
export function CatalogSectionLinks() {
  const { data: tree } = useCategoryTree();
  if (!tree || tree.length === 0) return null;

  return (
    <ul className={styles.list}>
      {tree.map((section) => (
        <li key={section.id}>
          <Link to={catalogHref({ cat: section.slug })}>{section.name}</Link>
        </li>
      ))}
    </ul>
  );
}
