import { describe, expect, it } from 'vitest';
import {
  colorName,
  detectBackground,
  fitSize,
  removeBackground,
  rgbToLab,
  toLab,
  TOLERANCE,
  type BackgroundOptions,
  type Pixels,
  type PhotoPoint,
  type Rgb,
} from './background';
import { transparentPngSizes } from './image';

type Paint = (x: number, y: number) => Rgb | null;

const GREEN: Rgb = { r: 31, g: 168, b: 74 };
const WHITE: Rgb = { r: 250, g: 250, b: 250 };
const RED: Rgb = { r: 200, g: 24, b: 30 };
const BLUE: Rgb = { r: 20, g: 70, b: 190 };
const BLACK: Rgb = { r: 20, g: 20, b: 20 };

/** Foto sintética: cada capa pinta lo que le toca (la última gana); el resto es el fondo. */
function photo(size: number, background: Rgb, ...layers: Paint[]): Pixels {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = background;
      for (const layer of layers) color = layer(x, y) ?? color;
      data.set([color.r, color.g, color.b, 255], (y * size + x) * 4);
    }
  }
  return { width: size, height: size, data };
}

const rect =
  (x0: number, y0: number, x1: number, y1: number, color: Rgb): Paint =>
  (x, y) =>
    x >= x0 && x < x1 && y >= y0 && y < y1 ? color : null;

const ring =
  (cx: number, cy: number, inner: number, outer: number, color: Rgb): Paint =>
  (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    return d >= inner && d <= outer ? color : null;
  };

function run(pixels: Pixels, extra: Partial<BackgroundOptions> = {}) {
  const lab = toLab(pixels);
  const detection = detectBackground(pixels, lab);
  const result = removeBackground(pixels, lab, {
    color: detection.color,
    tolerance: TOLERANCE.initial,
    removeShadows: false,
    zones: [],
    ...extra,
  });
  return { detection, result };
}

function at(pixels: Pixels, x: number, y: number) {
  const i = (y * pixels.width + x) * 4;
  const d = pixels.data;
  return { r: d[i]!, g: d[i + 1]!, b: d[i + 2]!, a: d[i + 3]! };
}

const corners = (p: Pixels) => [
  at(p, 0, 0).a,
  at(p, p.width - 1, 0).a,
  at(p, 0, p.height - 1).a,
  at(p, p.width - 1, p.height - 1).a,
];

describe('color y detección del fondo', () => {
  it('convierte a Lab con los valores de referencia', () => {
    expect(rgbToLab({ r: 255, g: 255, b: 255 }).l).toBeCloseTo(100, 0);
    expect(rgbToLab({ r: 0, g: 0, b: 0 }).l).toBeCloseTo(0, 0);
    const red = rgbToLab({ r: 255, g: 0, b: 0 });
    expect(red.l).toBeCloseTo(53.2, 0);
    expect(red.a).toBeCloseTo(80.1, 0);
  });

  it.each([
    [GREEN, 'verde'],
    [WHITE, 'blanco'],
    [BLUE, 'azul'],
    [{ r: 128, g: 130, b: 129 }, 'gris'],
    [{ r: 15, g: 15, b: 15 }, 'negro'],
    [RED, 'rojo'],
  ])('detecta un fondo sólido %o como %s', (background, name) => {
    const pixels = photo(60, background, rect(20, 20, 40, 40, BLACK));
    const { color, confidence } = detectBackground(pixels, toLab(pixels));
    expect(colorName(color.lab)).toBe(name);
    expect(confidence).toBeGreaterThan(0.9);
  });

  it('avisa cuando los bordes no son de un solo color', () => {
    const pixels = photo(60, GREEN, rect(0, 0, 30, 60, RED), rect(0, 40, 60, 60, BLUE));
    expect(detectBackground(pixels, toLab(pixels)).confidence).toBeLessThan(0.6);
  });
});

describe('quitar el fondo', () => {
  it('fondo verde: quita el fondo y deja el producto rojo intacto', () => {
    const { result } = run(photo(80, GREEN, rect(20, 20, 60, 60, RED)));
    expect(corners(result.pixels)).toEqual([0, 0, 0, 0]);
    expect(at(result.pixels, 40, 40)).toEqual({ ...RED, a: 255 });
    expect(result.removed).toBeCloseTo(1 - (40 * 40) / (80 * 80), 1);
  });

  it('producto blanco sobre fondo blanco: conserva el interior que no toca el borde', () => {
    // Un casco blanco con contorno gris: su interior blanco no está conectado con el fondo
    const pixels = photo(
      80,
      WHITE,
      rect(15, 15, 65, 65, { r: 120, g: 120, b: 120 }),
      rect(18, 18, 62, 62, WHITE),
    );
    const { result } = run(pixels);
    expect(corners(result.pixels)).toEqual([0, 0, 0, 0]);
    expect(at(result.pixels, 40, 40).a).toBe(255);
    expect(at(result.pixels, 30, 50).a).toBe(255);
  });

  it('una parte del producto del color del fondo se conserva si no toca el borde', () => {
    const pixels = photo(80, GREEN, rect(20, 20, 60, 60, RED), rect(32, 32, 48, 48, GREEN));
    expect(at(run(pixels).result.pixels, 40, 40).a).toBe(255);
  });

  it('si esa parte toca el borde, se va con el fondo (límite conocido; la guía lo explica)', () => {
    const pixels = photo(80, GREEN, rect(20, 20, 60, 80, RED), rect(32, 50, 48, 80, GREEN));
    expect(at(run(pixels).result.pixels, 40, 70).a).toBe(0);
    expect(at(run(pixels).result.pixels, 25, 40).a).toBe(255);
  });

  it('el hueco de un disco queda hasta que se toca la zona', () => {
    const pixels = photo(100, GREEN, ring(50, 50, 12, 35, RED));
    const hole: PhotoPoint = { x: 0.5, y: 0.5 };
    expect(at(run(pixels).result.pixels, 50, 50).a).toBe(255);
    const tapped = run(pixels, { zones: [hole] }).result;
    expect(at(tapped.pixels, 50, 50).a).toBe(0);
    expect(at(tapped.pixels, 50, 25).a).toBe(255); // el disco sigue entero
    expect(tapped.ignoredZones).toBe(0);
  });

  it('una zona tocada sobre el producto no se quita y se informa', () => {
    const pixels = photo(80, GREEN, rect(20, 20, 60, 60, RED));
    const result = run(pixels, { zones: [{ x: 0.5, y: 0.5 }] }).result;
    expect(at(result.pixels, 40, 40).a).toBe(255);
    expect(result.ignoredZones).toBe(1);
  });

  it('fondo blanco con sombra suave: la sombra queda salvo con «Quitar sombras»', () => {
    // Sombra gris clara a la derecha y abajo del producto negro, conectada con el borde
    const shadow: Paint = (x, y) => {
      if (x < 30 || y < 30 || x >= 75 || y >= 75) return null;
      const v = 250 - Math.round(100 * (1 - Math.max(x - 55, y - 55, 0) / 20));
      return { r: v, g: v, b: v };
    };
    const pixels = photo(100, WHITE, shadow, rect(20, 20, 55, 55, BLACK));
    const kept = run(pixels).result;
    expect(at(kept.pixels, 57, 57).a).toBe(255);
    const removed = run(pixels, { removeShadows: true }).result;
    expect(at(removed.pixels, 57, 57).a).toBe(0);
    expect(at(removed.pixels, 37, 37)).toEqual({ ...BLACK, a: 255 });
  });

  it('más tolerancia quita más', () => {
    const near: Rgb = { r: 60, g: 150, b: 80 }; // verde parecido al fondo
    const pixels = photo(80, GREEN, rect(0, 0, 80, 10, near), rect(20, 20, 60, 60, RED));
    const low = run(pixels, { tolerance: 4 }).result.removed;
    const high = run(pixels, { tolerance: 40 }).result.removed;
    expect(high).toBeGreaterThan(low);
  });

  it('contorno: el píxel mezclado queda semitransparente y con menos verde del fondo (despill)', () => {
    // Borde real de una foto: 75 % fondo y 25 % producto
    const mix: Rgb = {
      r: GREEN.r * 0.75 + RED.r * 0.25,
      g: GREEN.g * 0.75 + RED.g * 0.25,
      b: GREEN.b * 0.75 + RED.b * 0.25,
    };
    const pixels = photo(80, GREEN, rect(19, 20, 20, 60, mix), rect(20, 20, 60, 60, RED));
    const edge = at(run(pixels).result.pixels, 19, 40);
    expect(edge.a).toBeGreaterThan(0);
    expect(edge.a).toBeLessThan(255);
    expect(edge.g).toBeLessThan(mix.g - 20);
    expect(edge.r).toBeGreaterThan(mix.r);
  });

  it('el contorno queda suave (sin dientes): el borde del producto baja un poco', () => {
    const { result } = run(photo(80, GREEN, rect(20, 20, 60, 60, RED)));
    const edge = at(result.pixels, 20, 40).a;
    expect(edge).toBeGreaterThan(128);
    expect(edge).toBeLessThan(255);
    expect(at(result.pixels, 22, 40).a).toBe(255);
  });

  it('lo que ya era transparente sigue transparente', () => {
    const pixels = photo(40, GREEN, rect(10, 10, 30, 30, RED));
    pixels.data[(5 * 40 + 20) * 4 + 3] = 0;
    pixels.data[(20 * 40 + 20) * 4 + 3] = 0; // un píxel transparente dentro del producto
    const out = run(pixels).result.pixels;
    expect(at(out, 20, 5).a).toBe(0);
    expect(at(out, 20, 20).a).toBe(0);
  });
});

describe('tamaños', () => {
  it('reduce sin agrandar', () => {
    expect(fitSize(4032, 3024, 512)).toEqual({ width: 512, height: 384 });
    expect(fitSize(300, 200, 512)).toEqual({ width: 300, height: 200 });
  });

  it('el PNG transparente prueba lados cada vez menores', () => {
    expect(transparentPngSizes(1200)).toEqual([1200, 1000, 800, 640, 512]);
    expect(transparentPngSizes(700)).toEqual([700, 640, 512]);
  });
});
