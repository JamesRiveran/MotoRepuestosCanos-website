import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';
import ogImage from '../../public/og-image.png?inline';

/** Metadatos del sitio en index.html (fase 9, textos aprobados el 5-dic). */
const head = new DOMParser().parseFromString(html, 'text/html').head;
const meta = (selector: string) => head.querySelector(selector)?.getAttribute('content');

describe('index.html', () => {
  it('título y descripción', () => {
    expect(head.querySelector('title')?.textContent).toBe(
      'Motorepuestos Canos · Repuestos y accesorios para tu moto',
    );
    expect(meta('meta[name="description"]')).toBe(
      'Encuentra repuestos, cascos y accesorios para tu moto en Motorepuestos Canos. Arma tu lista y pide tu cotización por WhatsApp; te confirmamos la disponibilidad.',
    );
  });

  it('tarjeta Open Graph', () => {
    expect(meta('meta[property="og:type"]')).toBe('website');
    expect(meta('meta[property="og:locale"]')).toBe('es_CR');
    expect(meta('meta[property="og:title"]')).toBe('Motorepuestos Canos · Repuestos para tu moto');
    expect(meta('meta[property="og:description"]')).toBe(
      'Busca en nuestro catálogo, arma tu lista y cotiza por WhatsApp.',
    );
    expect(meta('meta[property="og:image"]')).toBe('/og-image.png');
    expect(meta('meta[property="og:image:width"]')).toBe('1200');
    expect(meta('meta[property="og:image:height"]')).toBe('630');
  });

  it('la imagen Open Graph existe y mide 1200 × 630 (PNG)', () => {
    expect(ogImage.startsWith('data:image/png;base64,')).toBe(true);
    const bytes = Uint8Array.from(atob(ogImage.split(',')[1] ?? ''), (c) => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    expect(String.fromCharCode(...bytes.subarray(1, 4))).toBe('PNG');
    expect(view.getUint32(16)).toBe(1200);
    expect(view.getUint32(20)).toBe(630);
  });

  it('los textos para compartir no mencionan precios ni existencias', () => {
    const texts = [
      ...head.querySelectorAll('title, meta[name="description"], meta[property^="og:"]'),
    ]
      .map((el) => el.getAttribute('content') ?? el.textContent ?? '')
      .join(' ');
    expect(texts).not.toMatch(/₡|precio|stock|existencia|agotad|inventario/i);
  });
});
