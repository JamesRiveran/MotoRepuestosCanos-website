import styles from './BrandsStrip.module.css';

/** «Marcas que encontrarás» (RF-49). Mientras el negocio no confirme la lista, no se muestra. */
export function BrandsStrip({ brands }: { brands: readonly string[] | null }) {
  if (!brands || brands.length === 0) return null;
  return (
    <section className="container" aria-labelledby="marcas-titulo">
      <h2 id="marcas-titulo" className={styles.heading}>
        Marcas que encontrarás
      </h2>
      <ul className={styles.list}>
        {brands.map((brand) => (
          <li key={brand}>{brand}</li>
        ))}
      </ul>
    </section>
  );
}
