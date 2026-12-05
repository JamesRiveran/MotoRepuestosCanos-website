/**
 * Carga real por lotes con reintentos. La lista de lo cargado se guarda antes de escribir y se marca
 * «completa» o «incompleta» al terminar; con ella se revierte (rollback.ts).
 */
import {
  countProducts,
  insertProductCategories,
  insertProducts,
  updatePriceAndStock,
  type AdminClient,
} from './database.ts';
import { hasChanges, toProductRow, type LoadPlan } from './load.ts';
import { writeManifest, type Manifest } from './manifest.ts';
import { chunks, withRetries } from './retry.ts';

const BATCH = 500;

/** Slugs del plan que no existen en la base (si hay alguno, no se carga nada). */
export function missingCategories(plan: LoadPlan, categoryIds: ReadonlyMap<string, string>) {
  return [
    ...new Set(
      plan.inserts.map((i) => i.planned.product.categorySlug).filter((s) => !categoryIds.has(s)),
    ),
  ];
}

export async function applyLoad(
  client: AdminClient,
  plan: LoadPlan,
  categoryIds: ReadonlyMap<string, string>,
  manifest: Manifest,
  manifestPath: string,
): Promise<void> {
  writeManifest(manifestPath, manifest);
  try {
    const batches = chunks(plan.inserts, BATCH);
    for (const [index, batch] of batches.entries()) {
      const label = `Lote ${index + 1}/${batches.length}`;
      await withRetries(label, () =>
        insertProducts(
          client,
          batch.map((i) => toProductRow(i.id, i.planned.product)),
        ),
      );
      await withRetries(`${label} (categorías)`, () =>
        insertProductCategories(
          client,
          batch.map((i) => ({
            product_id: i.id,
            category_id: categoryIds.get(i.planned.product.categorySlug)!,
          })),
        ),
      );
      console.log(`  ${label}: ${batch.length} productos`);
    }
    for (const update of plan.updates.filter(hasChanges)) {
      await withRetries(`Actualizar ${update.planned.product.sku}`, () =>
        updatePriceAndStock(client, update.id, update.after),
      );
    }
    const inserted = await countByIds(
      client,
      plan.inserts.map((i) => i.id),
    );
    if (inserted !== plan.inserts.length) {
      throw new Error(`Se esperaban ${plan.inserts.length} productos nuevos y hay ${inserted}.`);
    }
    Object.assign(manifest, { status: 'completa', finishedAt: new Date().toISOString() });
  } catch (error) {
    Object.assign(manifest, {
      status: 'incompleta',
      finishedAt: new Date().toISOString(),
      error: (error as Error).message,
    });
    throw error;
  } finally {
    writeManifest(manifestPath, manifest);
  }
}

/** Cuántos de esos id existen en la base (en lotes de 200 para no alargar la URL). */
export async function countByIds(client: AdminClient, ids: readonly string[]): Promise<number> {
  let total = 0;
  for (const batch of chunks(ids, 200)) {
    total += await withRetries('Contar', () => countProducts(client, { ids: batch }));
  }
  return total;
}
