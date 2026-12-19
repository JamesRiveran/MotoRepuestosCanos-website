/**
 * Reversión de una carga a partir de su lista (manifest): borra los productos que creó —solo si siguen
 * ocultos y sin foto— y devuelve a los existentes el precio sin IVA y el stock que tenían antes.
 * Solo listas de la versión 2 (v2.15); las anteriores guardan precios finales y no sirven.
 */
import { countByIds } from './apply.ts';
import { deleteUntouchedProducts, updatePriceAndStock, type AdminClient } from './database.ts';
import type { Manifest } from './manifest.ts';
import { chunks, withRetries } from './retry.ts';

export type RollbackResult = { deleted: number; kept: number; restored: number };

export async function rollbackLoad(
  client: AdminClient,
  manifest: Manifest,
  dryRun: boolean,
): Promise<RollbackResult> {
  const ids = manifest.inserted.map((i) => i.id);
  const present = await countByIds(client, ids);
  const changed = manifest.updated.filter(
    (u) => u.before.basePrice !== u.after.basePrice || u.before.stock !== u.after.stock,
  );
  if (dryRun) return { deleted: present, kept: 0, restored: changed.length };

  let deleted = 0;
  for (const [index, batch] of chunks(ids, 200).entries()) {
    deleted += await withRetries(`Borrar lote ${index + 1}`, () =>
      deleteUntouchedProducts(client, batch),
    );
  }
  for (const u of changed) {
    await withRetries(`Restaurar ${u.sku}`, () => updatePriceAndStock(client, u.id, u.before));
  }
  const kept = await countByIds(client, ids);
  return { deleted, kept, restored: changed.length };
}
