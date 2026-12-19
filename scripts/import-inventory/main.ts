/**
 * Carga masiva del inventario (fase 8). Ver README.md.
 *
 *   npm run import:inventory -- --dry-run [--existing productos.json] [--file inventario.xlsx]
 *   npm run import:inventory -- --apply [--file inventario.xlsx]
 *   npm run import:inventory -- --rollback data/reportes/carga_….json [--dry-run]
 *
 * El modo de prueba no escribe nada. Lee los productos existentes de la base (con la clave de
 * .env.local) o de un JSON `[{ id, sku, basePrice, stock }]` pasado con --existing.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { applyLoad, missingCategories } from './apply.ts';
import { createAdminClient, fetchCategoryIds, fetchExistingProducts } from './database.ts';
import { parseInventory } from './inventory.ts';
import { buildLoadPlan, hasChanges, type ExistingProduct, type LoadPlan } from './load.ts';
import { createManifest, readManifest } from './manifest.ts';
import { planImport } from './plan.ts';
import { buildReport, findIssues } from './report.ts';
import { rollbackLoad } from './rollback.ts';
import { readFirstSheet } from './xlsx.ts';
import { buildXlsx } from './xlsx-writer.ts';

const DEFAULT_FILE = 'data/Inventario_20261204_1250.xlsx';
const REPORT_DIR = 'data/reportes';

function stamp(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Costa_Rica',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}${get('month')}${get('day')}_${get('hour')}${get('minute')}${get('second')}`;
}

function readExisting(path: string): ExistingProduct[] {
  const rows = JSON.parse(readFileSync(path, 'utf8')) as ExistingProduct[];
  return rows.map((r) => ({
    id: r.id,
    sku: r.sku,
    basePrice: Number(r.basePrice),
    stock: Number(r.stock),
  }));
}

function printPlan(load: LoadPlan) {
  console.log(`Productos nuevos (ocultos): ${load.inserts.length}`);
  console.log(
    `Existentes actualizados (solo precio y stock): ${load.updates.length}, con cambios: ${load.updates.filter(hasChanges).length}`,
  );
  console.log(`Excluidos por SKU repetido en el Excel: ${load.excluded.length}`);
  console.log(`Excluidos por SKU repetido en la base: ${load.conflicts.length}`);
}

async function runLoad(file: string, mode: 'dry-run' | 'apply', existingFile?: string) {
  const now = new Date();
  const { items, rejected } = parseInventory(readFirstSheet(file));
  const planned = planImport(items);
  const client = mode === 'apply' || !existingFile ? createAdminClient() : null;
  const existing = client ? await fetchExistingProducts(client) : readExisting(existingFile!);
  const load = buildLoadPlan(planned, existing, randomUUID);
  const findings = findIssues(planned);

  mkdirSync(REPORT_DIR, { recursive: true });
  const name = mode === 'apply' ? 'Reporte_carga_real' : 'Reporte_carga_prueba';
  const reportPath = join(REPORT_DIR, `${name}_${stamp(now)}.xlsx`);
  const modeText =
    mode === 'apply'
      ? `Carga real (${now.toISOString()})`
      : `Prueba (--dry-run): no se escribió nada. Productos existentes: ${client ? 'leídos de la base' : basename(existingFile!)}`;
  writeFileSync(
    reportPath,
    buildXlsx(buildReport(basename(file), planned, rejected, { mode: modeText, load })),
  );

  console.log(mode === 'apply' ? 'CARGA REAL' : 'Modo de prueba: no se escribió nada en la base.');
  console.log(
    `Archivo: ${file} (${planned.length + rejected.length} artículos, ${rejected.length} filas inválidas)`,
  );
  console.log(`Productos en la base antes: ${existing.length}`);
  printPlan(load);
  console.log(
    `Revisión: stock negativo ${findings.negativeStock.length} · decimal ${findings.decimalStock.length} · precio < costo ${findings.belowCost.length} · Otros repuestos ${findings.otherParts.length} · cascos sin tipo ${findings.helmetsWithoutType.length}`,
  );
  console.log(`Reporte: ${reportPath}`);
  if (mode === 'dry-run' || !client) return;

  const categoryIds = await fetchCategoryIds(client);
  const missing = missingCategories(load, categoryIds);
  if (missing.length > 0)
    throw new Error(`Categorías inexistentes en la base: ${missing.join(', ')}. No se cargó nada.`);
  const manifestPath = join(REPORT_DIR, `carga_${stamp(now)}.json`);
  console.log(`Lista de lo cargado (para revertir): ${manifestPath}`);
  const manifest = createManifest(basename(file), load, now);
  await applyLoad(client, load, categoryIds, manifest, manifestPath);
  console.log(
    `Carga completa. Para revertir: npm run import:inventory -- --rollback ${manifestPath}`,
  );
}

async function runRollback(manifestPath: string, dryRun: boolean) {
  const manifest = readManifest(manifestPath);
  const result = await rollbackLoad(createAdminClient(), manifest, dryRun);
  if (dryRun) {
    console.log(`Modo de prueba de la reversión: no se borró nada.`);
    console.log(`Productos de esta carga presentes en la base: ${result.deleted}`);
    console.log(`Existentes cuyo precio y stock se restaurarían: ${result.restored}`);
    return;
  }
  console.log(`Borrados: ${result.deleted}`);
  console.log(`Conservados (publicados o con foto; revisar a mano): ${result.kept}`);
  console.log(`Existentes restaurados a su precio y stock anteriores: ${result.restored}`);
}

async function main() {
  const { values } = parseArgs({
    options: {
      'dry-run': { type: 'boolean', default: false },
      apply: { type: 'boolean', default: false },
      rollback: { type: 'string' },
      existing: { type: 'string' },
      file: { type: 'string', default: DEFAULT_FILE },
    },
  });
  if (values.rollback) return runRollback(values.rollback, values['dry-run']);
  if (values.apply && values['dry-run']) throw new Error('Usa --apply o --dry-run, no los dos.');
  if (values.apply) return runLoad(values.file, 'apply');
  if (values['dry-run']) return runLoad(values.file, 'dry-run', values.existing);
  throw new Error(
    'Indica --dry-run, --apply o --rollback <lista>. Ver scripts/import-inventory/README.md.',
  );
}

main().catch((error: Error) => {
  console.error(`Error: ${error.message}`);
  process.exitCode = 1;
});
