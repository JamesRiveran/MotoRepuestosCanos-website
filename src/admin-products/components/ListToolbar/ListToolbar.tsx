import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Input, Select } from '@/shared/ui';
import type { AdminListParams, CategoryOption } from '../../model';
import styles from './ListToolbar.module.css';

export type ListToolbarProps = {
  params: AdminListParams;
  categories: readonly CategoryOption[];
  onChange: (patch: Partial<AdminListParams>) => void;
  /** Sin «Ver existencias» no hay filtro ni orden por stock. */
  showStock?: boolean;
};

const SEARCH_DELAY = 350;

/** Búsqueda por nombre o SKU, filtros y orden del listado. */
export function ListToolbar({ params, categories, onChange, showStock = true }: ListToolbarProps) {
  const [text, setText] = useState(params.q);
  useEffect(() => setText(params.q), [params.q]);
  useEffect(() => {
    if (text.trim() === params.q) return;
    const timer = setTimeout(() => onChange({ q: text.trim() }), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [text, params.q, onChange]);

  return (
    <div className={styles.toolbar} role="search">
      <div className={styles.search}>
        <Search size={18} className={styles.icon} aria-hidden="true" />
        <Input
          label="Buscar por nombre o SKU"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Buscar por nombre o SKU"
          className={styles.searchInput}
        />
      </div>
      <Select
        label="Categoría"
        value={params.category}
        onChange={(e) => onChange({ category: e.target.value })}
        options={[
          { value: '', label: 'Todas' },
          ...categories.map((c) => ({ value: c.slug, label: c.label })),
        ]}
      />
      <Select
        label="Estado"
        value={params.visibility}
        onChange={(e) => onChange({ visibility: e.target.value as AdminListParams['visibility'] })}
        options={[
          { value: 'todos', label: 'Todos' },
          { value: 'publicados', label: 'Publicados' },
          { value: 'ocultos', label: 'Ocultos' },
        ]}
      />
      {showStock && (
        <Select
          label="Stock"
          value={params.stock}
          onChange={(e) => onChange({ stock: e.target.value as AdminListParams['stock'] })}
          options={[
            { value: 'todos', label: 'Todos' },
            { value: 'con-stock', label: 'Con existencias' },
            { value: 'sin-stock', label: 'Sin existencias (0)' },
            { value: 'negativo', label: 'Negativo' },
          ]}
        />
      )}
      <Select
        label="Orden"
        value={params.sort}
        onChange={(e) => onChange({ sort: e.target.value as AdminListParams['sort'] })}
        options={[
          { value: 'recientes', label: 'Modificados recientemente' },
          { value: 'nombre', label: 'Nombre (A–Z)' },
          { value: 'precio-asc', label: 'Precio: menor a mayor' },
          { value: 'precio-desc', label: 'Precio: mayor a menor' },
          ...(showStock ? [{ value: 'stock-asc', label: 'Stock: menor a mayor' }] : []),
        ]}
      />
    </div>
  );
}
