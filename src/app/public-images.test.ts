import { describe, expect, it } from 'vitest';
import { content } from '@/shared/config';

/*
 * Las fotos y logos publicados no llevan metadatos (EXIF, XMP): las fotos del local traían la
 * ubicación GPS de la cámara. Se generan sin metadatos (ver docs/CONTENIDO_PENDIENTE.md); esta
 * prueba avisa si alguna vez se sube una con metadatos.
 */
const files = import.meta.glob<string>('/public/**/*.webp', {
  query: '?inline',
  import: 'default',
  eager: true,
});

function bytes(dataUrl: string): Uint8Array {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(',') + 1));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** Identificadores de los bloques de un WebP (contenedor RIFF). */
function chunks(data: Uint8Array): string[] {
  const view = new DataView(data.buffer);
  const ids: string[] = [];
  for (let i = 12; i + 8 <= data.length;) {
    ids.push(String.fromCharCode(...data.subarray(i, i + 4)).trim());
    const size = view.getUint32(i + 4, true);
    i += 8 + size + (size % 2);
  }
  return ids;
}

describe('imágenes publicadas', () => {
  it('ningún WebP de public/ trae EXIF ni XMP', () => {
    const entries = Object.entries(files);
    expect(entries.length).toBeGreaterThan(0);
    for (const [file, dataUrl] of entries) {
      const data = bytes(dataUrl);
      expect(String.fromCharCode(...data.subarray(8, 12)), file).toBe('WEBP');
      expect(chunks(data), file).not.toContain('EXIF');
      expect(chunks(data), file).not.toContain('XMP');
    }
  });

  it('cada foto de las secciones del inicio existe en todos sus tamaños', () => {
    const photos = Object.values(content.sectionPhotos);
    expect(photos.length).toBeGreaterThan(0);
    for (const photo of photos) {
      for (const entry of photo.srcSet.split(', ')) {
        const path = entry.split(' ')[0];
        expect(files[`/public${path}`], path).toBeDefined();
      }
    }
  });

  it('cada foto de Quiénes somos existe en todos sus tamaños', () => {
    for (const photo of content.about.photos) {
      for (const entry of photo.srcSet.split(', ')) {
        const path = entry.split(' ')[0];
        expect(files[`/public${path}`], path).toBeDefined();
      }
    }
  });
});
