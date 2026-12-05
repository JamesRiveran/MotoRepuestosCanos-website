import type { ReactNode } from 'react';
import { ProductCard, type CatalogProduct } from '@/catalog';
import { ButtonLink, SectionHeader } from '@/shared/ui';
import styles from './RecentProducts.module.css';

export type RecentProductsProps = {
  products: readonly CatalogProduct[];
  catalogHref: string;
  renderProductActions?: (product: CatalogProduct) => ReactNode;
};

/** «Recién agregados»: los productos visibles más nuevos (RF-49). Sin productos, no se muestra. */
export function RecentProducts({
  products,
  catalogHref,
  renderProductActions,
}: RecentProductsProps) {
  if (products.length === 0) return null;

  return (
    <section className="container" aria-labelledby="recientes-titulo">
      <SectionHeader
        eyebrow="Novedades"
        title="Recién agregados"
        titleId="recientes-titulo"
        action={
          <ButtonLink to={catalogHref} variant="secondary" size="sm">
            Ver más productos
          </ButtonLink>
        }
      />
      <ul className={styles.grid}>
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} actions={renderProductActions?.(product)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
