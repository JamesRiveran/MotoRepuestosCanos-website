import { describe, expect, it } from 'vitest';
import headers from '../../public/_headers?raw';

/*
 * public/_headers lo lee Cloudflare al publicar. Caché larga solo para /assets/ (nombres con
 * hash); index.html nunca puede quedar en caché larga o una publicación no se vería.
 */

function rules(text: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  let current: string[] | null = null;
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (/^\S/.test(line)) map.set(line.trim(), (current = []));
    else current?.push(line.trim());
  }
  return map;
}

describe('public/_headers', () => {
  it('existe', () => {
    expect(headers).toBeTypeOf('string');
  });

  it('da caché larga e inmutable a /assets/', () => {
    expect(rules(headers).get('/assets/*')).toEqual([
      'Cache-Control: public, max-age=31536000, immutable',
    ]);
  });

  it('no da caché larga a nada más (index.html y rutas de la SPA)', () => {
    const others = [...rules(headers)].filter(([path]) => path !== '/assets/*');
    for (const [, lines] of others) {
      expect(lines.join('\n')).not.toMatch(/max-age=[1-9]|immutable/);
    }
  });
});
