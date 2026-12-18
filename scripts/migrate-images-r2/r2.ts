/**
 * Escritura en R2 con Wrangler y la sesión de `wrangler login` del usuario (sin claves guardadas).
 * Se llama a wrangler.js con el mismo Node, sin shell (Windows no necesita comillas).
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { BUCKET } from './sources.ts';
import { IMAGE_CACHE_CONTROL } from './plan.ts';

const WRANGLER = join('node_modules', 'wrangler', 'bin', 'wrangler.js');

export function putObject(key: string, file: string, contentType: string): void {
  const result = spawnSync(
    process.execPath,
    [
      WRANGLER,
      'r2',
      'object',
      'put',
      `${BUCKET}/${key}`,
      '--file',
      file,
      '--content-type',
      contentType,
      '--cache-control',
      IMAGE_CACHE_CONTROL,
      '--remote',
    ],
    { encoding: 'utf8', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } },
  );
  if (result.status !== 0) {
    const detail = `${result.stderr ?? ''}${result.stdout ?? ''}`.trim().split('\n').slice(-5);
    throw new Error(`wrangler r2 object put ${key} falló:\n${detail.join('\n')}`);
  }
}
