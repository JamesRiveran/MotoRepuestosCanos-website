/**
 * Carga masiva inicial del inventario (fase 8). Por ahora solo existe el modo de prueba:
 *
 *   npm run import:inventory -- --dry-run [--file data/Inventario_20261204_1250.xlsx]
 *
 * Lee el Excel, clasifica cada artículo y escribe el reporte para el negocio en data/reportes/
 * (ignorado por Git: incluye costos). No se conecta a Supabase ni escribe en la base.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { parseInventory } from './inventory.ts';
import { planImport } from './plan.ts';
import { buildReport, findIssues } from './report.ts';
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
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}${get('month')}${get('day')}_${get('hour')}${get('minute')}`;
}

function main() {
  const { values } = parseArgs({
    options: {
      'dry-run': { type: 'boolean', default: false },
      file: { type: 'string', default: DEFAULT_FILE },
    },
  });
  if (!values['dry-run']) {
    console.error(
      'La carga real todavía no está disponible: usa --dry-run para generar el reporte.',
    );
    process.exitCode = 1;
    return;
  }

  const file = values.file;
  const { items, rejected } = parseInventory(readFirstSheet(file));
  const planned = planImport(items);
  const findings = findIssues(planned);

  mkdirSync(REPORT_DIR, { recursive: true });
  const output = join(REPORT_DIR, `Reporte_carga_inventario_${stamp(new Date())}.xlsx`);
  writeFileSync(output, buildXlsx(buildReport(basename(file), planned, rejected)));

  console.log(`Modo de prueba: no se escribió nada en la base.`);
  console.log(`Archivo: ${file}`);
  console.log(`Artículos que se cargarían (todos ocultos): ${planned.length}`);
  console.log(`Filas que no se pueden cargar: ${rejected.length}`);
  console.log(
    `SKU repetidos: ${new Set(findings.duplicateSkus.map((p) => p.product.sku)).size} códigos, ${findings.duplicateSkus.length} filas`,
  );
  console.log(
    `Stock negativo: ${findings.negativeStock.length} · decimal: ${findings.decimalStock.length}`,
  );
  console.log(`Precio de venta menor al costo: ${findings.belowCost.length}`);
  console.log(
    `En «Otros repuestos»: ${findings.otherParts.length} · Cascos sin tipo: ${findings.helmetsWithoutType.length}`,
  );
  console.log(`Reporte: ${output}`);
}

main();
