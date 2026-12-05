/**
 * Lista de lo cargado, para poder revertir. Se escribe ANTES de tocar la base (los id de los productos
 * nuevos se generan aquí) y se actualiza al terminar, así que sirve aunque la carga se corte a medias.
 * Vive en data/reportes/ (ignorado por Git).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import type { LoadPlan } from './load.ts';

type PriceStock = { price: number; stock: number };

export type Manifest = {
  version: 1;
  file: string;
  startedAt: string;
  finishedAt: string | null;
  status: 'en curso' | 'completa' | 'incompleta';
  error: string | null;
  /** Productos creados por esta carga (los que borra la reversión). */
  inserted: { id: string; sku: string }[];
  /** Productos existentes: valores antes y después (la reversión restaura `before`). */
  updated: { id: string; sku: string; before: PriceStock; after: PriceStock }[];
  /** Filas no cargadas por SKU repetido en el Excel o en la base. */
  excluded: { sku: string; row: number; name: string; reason: string }[];
};

export function createManifest(file: string, plan: LoadPlan, now: Date): Manifest {
  return {
    version: 1,
    file,
    startedAt: now.toISOString(),
    finishedAt: null,
    status: 'en curso',
    error: null,
    inserted: plan.inserts.map((i) => ({ id: i.id, sku: i.planned.product.sku })),
    updated: plan.updates.map((u) => ({
      id: u.id,
      sku: u.planned.product.sku,
      before: u.before,
      after: u.after,
    })),
    excluded: [
      ...plan.excluded.map((p) => ({
        sku: p.product.sku,
        row: p.item.row,
        name: p.product.name,
        reason: 'SKU repetido en el Excel',
      })),
      ...plan.conflicts.map((p) => ({
        sku: p.product.sku,
        row: p.item.row,
        name: p.product.name,
        reason: 'SKU repetido en la base',
      })),
    ],
  };
}

export function writeManifest(path: string, manifest: Manifest): void {
  writeFileSync(path, `${JSON.stringify(manifest, null, 2)}\n`);
}

export function readManifest(path: string): Manifest {
  const data = JSON.parse(readFileSync(path, 'utf8')) as Manifest;
  if (data.version !== 1 || !Array.isArray(data.inserted) || !Array.isArray(data.updated)) {
    throw new Error(`${path} no es una lista de carga válida.`);
  }
  return data;
}
