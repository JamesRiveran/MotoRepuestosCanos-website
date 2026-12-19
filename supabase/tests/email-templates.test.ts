// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Plantillas de correo de Supabase Auth (supabase/templates/): se pegan a mano en el dashboard,
 * así que esta prueba vigila lo que no se ve al pegarlas: variables, imágenes solo del dominio
 * (y que existan en public/), texto alternativo del logo y el plazo del enlace.
 */
const root = fileURLToPath(new URL('../../', import.meta.url));
const SITE = 'https://motorepuestoscanos.com';
/** Email OTP Expiration en Supabase Auth: 86400 s desde el 19-dic. */
const EXPIRY_TEXT = 'vence en 24 horas';

const read = (path: string) => readFileSync(`${root}${path}`, 'utf8');

function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(`${root}${path}`);
  expect(bytes.subarray(1, 4).toString('ascii')).toBe('PNG');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe.each(['recovery', 'invite'])('plantilla de correo %s', (name) => {
  const html = read(`supabase/templates/${name}.html`);

  it('usa las variables de Supabase y el enlace en botón, Outlook y texto', () => {
    expect(html.match(/\{\{ \.ConfirmationURL \}\}/g)).toHaveLength(4);
    expect(html).toContain('{{ .Email }}');
    expect(html).toContain(
      '{{ if .Data.display_name }}Hola, {{ .Data.display_name }}:{{ else }}Hola:{{ end }}',
    );
  });

  it('solo carga imágenes PNG del dominio que existen en public/', () => {
    const sources = [...html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1] ?? '');
    expect(sources).toHaveLength(2);
    for (const src of sources) {
      expect(src.startsWith(`${SITE}/correo/`)).toBe(true);
      const file = `public${src.slice(SITE.length)}`;
      expect(existsSync(`${root}${file}`)).toBe(true);
      expect(pngSize(file)).toEqual({ width: 360, height: 168 });
    }
    expect(html.match(/alt="Motorepuestos Canos"/g)).toHaveLength(2);
  });

  it('no enlaza a otros sitios ni trae scripts', () => {
    const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    for (const link of links) expect(['{{ .ConfirmationURL }}', SITE]).toContain(link);
    expect(html).not.toMatch(/<script/i);
  });

  it('dice el plazo configurado del enlace', () => {
    expect(html).toContain(EXPIRY_TEXT);
    expect(html).toContain('<html lang="es"');
  });
});
