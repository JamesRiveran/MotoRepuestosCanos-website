import styles from './CartHero.module.css';

/** Encabezado de /carrito. */
export function CartHero() {
  return (
    <div className={styles.hero}>
      <div className="container">
        <h1 className={styles.title}>Tu lista de repuestos</h1>
      </div>
    </div>
  );
}
