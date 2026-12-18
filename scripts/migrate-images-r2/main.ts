/**
 * Copia de las fotos de productos de Supabase Storage a Cloudflare R2 (18-dic). Ver README.md.
 *
 *   npm run migrate:images -- --dry-run              lee, genera miniaturas y reporta; no escribe
 *   npm run migrate:images -- --apply                sube foto y miniatura a R2 y las verifica
 *   npm run migrate:images -- --rollback [--dry-run] copia a Supabase las fotos que solo están en R2
 *
 * Nunca escribe en la base: `image_path` no cambia (las rutas son las mismas en R2). El bucket de
 * Supabase no se toca, salvo el rollback, que solo agrega lo que falta.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { planMigration, verifyPublished, type PlannedPhoto } from './plan.ts';
import { putObject } from './r2.ts';
import {
  download,
  fetchProductRows,
  loadConfig,
  sha256,
  supabasePublicUrl,
  uploadToSupabase,
  type Config,
} from './sources.ts';
import { createThumbnailer, type Thumbnailer } from './thumbnails.ts';

const REPORT_DIR = 'data/reportes';
const DEFAULT_BASE = 'https://img.motorepuestoscanos.com/';

type Entry = {
  path: string;
  productIds: string[];
  contentType: string;
  bytes: number;
  sha256: string;
  width: number;
  thumb: { path: string; bytes: number; sha256: string; width: number } | null;
  inR2: 'igual' | 'distinta' | 'no' | 'sin-dominio';
  result: 'pendiente' | 'subida' | 'ya-estaba' | 'error';
  problems: string[];
};

function stamp(date = new Date()): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\..+$/, '').replace('T', '_');
}

/** Estado de la foto en R2 por su dirección pública (una consulta nueva, sin caché). */
async function probeR2(base: string, path: string, expectedSha: string): Promise<Entry['inR2']> {
  try {
    const { fetched } = await download(`${base}${path}?verificacion=${Date.now()}`);
    if (fetched.status !== 200) return 'no';
    return fetched.sha256 === expectedSha ? 'igual' : 'distinta';
  } catch {
    return 'sin-dominio';
  }
}

async function prepare(
  config: Config,
  photo: PlannedPhoto,
  thumbnailer: Thumbnailer,
  base: string,
): Promise<{ entry: Entry; full: Buffer; thumb: Buffer | null }> {
  const entry: Entry = {
    path: photo.path,
    productIds: photo.productIds,
    contentType: photo.contentType,
    bytes: 0,
    sha256: '',
    width: 0,
    thumb: null,
    inR2: 'no',
    result: 'pendiente',
    problems: [],
  };
  const source = await download(supabasePublicUrl(config.supabaseUrl, photo.path));
  if (source.fetched.status !== 200) {
    entry.problems.push(`Supabase respondió HTTP ${source.fetched.status}`);
    entry.result = 'error';
    return { entry, full: source.bytes, thumb: null };
  }
  entry.bytes = source.bytes.length;
  entry.sha256 = source.fetched.sha256!;
  try {
    const thumb = await thumbnailer.make(source.bytes, photo.contentType);
    entry.width = thumb.source;
    entry.thumb = {
      path: photo.thumbPath,
      bytes: thumb.bytes.length,
      sha256: sha256(thumb.bytes),
      width: thumb.width,
    };
    entry.inR2 = await probeR2(base, photo.path, entry.sha256);
    return { entry, full: source.bytes, thumb: thumb.bytes };
  } catch (error) {
    entry.problems.push(`Miniatura: ${(error as Error).message}`);
    entry.result = 'error';
    return { entry, full: source.bytes, thumb: null };
  }
}

async function upload(entry: Entry, full: Buffer, thumb: Buffer, base: string) {
  const dir = mkdtempSync(join(tmpdir(), 'fotos-r2-'));
  try {
    const fullFile = join(dir, 'foto');
    const thumbFile = join(dir, 'miniatura');
    writeFileSync(fullFile, full);
    writeFileSync(thumbFile, thumb);
    // Primero la miniatura: si la grande ya está, el sitio nunca pide una miniatura que falta
    putObject(entry.thumb!.path, thumbFile, entry.contentType);
    putObject(entry.path, fullFile, entry.contentType);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const check = async (path: string, sha: string) =>
    verifyPublished(
      { sha256: sha, contentType: entry.contentType },
      (await download(`${base}${path}?verificacion=${Date.now()}`)).fetched,
    ).map((problem) => `${path}: ${problem}`);
  entry.problems.push(
    ...(await check(entry.path, entry.sha256)),
    ...(await check(entry.thumb!.path, entry.thumb!.sha256)),
  );
  entry.result = entry.problems.length === 0 ? 'subida' : 'error';
}

async function migrate(mode: 'dry-run' | 'apply', base: string) {
  const config = loadConfig();
  const rows = await fetchProductRows(config);
  const { photos, invalid } = planMigration(rows);
  console.log(`Productos con foto: ${rows.length} · fotos distintas: ${photos.length}`);
  if (invalid.length > 0)
    console.log(`Rutas que no cumplen la regla (no se copian): ${invalid.length}`);

  const thumbnailer = await createThumbnailer();
  const entries: Entry[] = [];
  try {
    for (const [index, photo] of photos.entries()) {
      const { entry, full, thumb } = await prepare(config, photo, thumbnailer, base);
      if (mode === 'apply' && entry.result !== 'error' && thumb) {
        if (entry.inR2 === 'igual') entry.result = 'ya-estaba';
        else await upload(entry, full, thumb, base);
      }
      entries.push(entry);
      const flag = entry.problems.length > 0 ? `  ⚠ ${entry.problems.join('; ')}` : '';
      console.log(`${index + 1}/${photos.length} ${entry.path} · ${entry.result}${flag}`);
    }
  } finally {
    await thumbnailer.close();
  }

  const sum = (pick: (e: Entry) => number) => entries.reduce((total, e) => total + pick(e), 0);
  const summary = {
    fotos: entries.length,
    bytesFotos: sum((e) => e.bytes),
    bytesMiniaturas: sum((e) => e.thumb?.bytes ?? 0),
    tipos: Object.fromEntries(
      [...new Set(entries.map((e) => e.contentType))].map((type) => [
        type,
        entries.filter((e) => e.contentType === type).length,
      ]),
    ),
    enR2: Object.fromEntries(
      (['igual', 'distinta', 'no', 'sin-dominio'] as const).map((s) => [
        s,
        entries.filter((e) => e.inR2 === s).length,
      ]),
    ),
    resultado: Object.fromEntries(
      (['pendiente', 'subida', 'ya-estaba', 'error'] as const).map((s) => [
        s,
        entries.filter((e) => e.result === s).length,
      ]),
    ),
    rutasInvalidas: invalid.length,
  };
  mkdirSync(REPORT_DIR, { recursive: true });
  const name = mode === 'apply' ? 'migracion_r2' : 'migracion_r2_prueba';
  const file = join(REPORT_DIR, `${name}_${stamp()}.json`);
  writeFileSync(
    file,
    JSON.stringify(
      { modo: mode, fecha: new Date().toISOString(), base, summary, invalid, entries },
      null,
      2,
    ),
  );
  console.log(JSON.stringify(summary, null, 2));
  console.log(`Reporte: ${file}`);
  return summary.resultado.error === 0 && invalid.length === 0;
}

/** Copia a Supabase las fotos de la base que solo están en R2 (las subidas después del cambio). */
async function rollback(dryRun: boolean, base: string) {
  const config = loadConfig();
  const { photos } = planMigration(await fetchProductRows(config));
  let missing = 0;
  let failed = 0;
  for (const photo of photos) {
    const inSupabase = await download(supabasePublicUrl(config.supabaseUrl, photo.path));
    if (inSupabase.fetched.status === 200) continue;
    missing++;
    if (dryRun) {
      console.log(`Falta en Supabase: ${photo.path}`);
      continue;
    }
    const fromR2 = await download(`${base}${photo.path}`);
    if (fromR2.fetched.status !== 200) {
      failed++;
      console.log(`⚠ ${photo.path}: no está en R2 (HTTP ${fromR2.fetched.status})`);
      continue;
    }
    await uploadToSupabase(config, photo.path, fromR2.bytes, photo.contentType);
    console.log(`Copiada a Supabase: ${photo.path}`);
  }
  console.log(`Fotos que faltaban en Supabase: ${missing}${dryRun ? ' (no se copió nada)' : ''}`);
  return failed === 0;
}

const { values } = parseArgs({
  options: {
    'dry-run': { type: 'boolean', default: false },
    apply: { type: 'boolean', default: false },
    rollback: { type: 'boolean', default: false },
    base: { type: 'string', default: DEFAULT_BASE },
  },
});
const base = values.base.replace(/\/*$/, '/');

let ok: boolean;
if (values.rollback) ok = await rollback(values['dry-run'], base);
else if (values.apply && !values['dry-run']) ok = await migrate('apply', base);
else if (values['dry-run']) ok = await migrate('dry-run', base);
else {
  console.log('Usa --dry-run, --apply o --rollback (ver scripts/migrate-images-r2/README.md).');
  ok = false;
}
process.exitCode = ok ? 0 : 1;
