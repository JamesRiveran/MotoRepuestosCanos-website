/**
 * Quitar el fondo de un solo color de una foto (requerimientos v2.12, RF-29). Lógica pura sobre
 * píxeles RGBA (como `ImageData`), sin React ni el navegador: la usan la vista previa y el Worker.
 *
 * 1. El color del fondo se detecta en una franja de los bordes, en Lab (perceptual).
 * 2. Se quita solo el fondo conectado con los bordes (crecimiento de región): una parte del producto
 *    del mismo color que no toca el borde se conserva. Una zona encerrada (el hueco de un disco) se
 *    quita tocándola (`zones`).
 * 3. El contorno queda semitransparente: la transparencia sale de la diferencia de color en una
 *    franja de transición, el color del borde se separa del fondo («despill») y un suavizado leve
 *    quita los dientes.
 */

export type Pixels = { width: number; height: number; data: Uint8ClampedArray };
export type Rgb = { r: number; g: number; b: number };
export type Lab = { l: number; a: number; b: number };
export type BackgroundColor = { rgb: Rgb; lab: Lab };
export type Detection = { color: BackgroundColor; confidence: number };
/** Punto de la foto en fracciones (0 a 1) de su ancho y su alto. */
export type PhotoPoint = { x: number; y: number };

export type BackgroundOptions = {
  color: BackgroundColor;
  /** Diferencia de color (ΔE) hasta la que un píxel cuenta como fondo. */
  tolerance: number;
  removeShadows: boolean;
  /** Zonas tocadas por el administrador para quitarlas aunque no toquen el borde. */
  zones: readonly PhotoPoint[];
};

export type BackgroundResult = {
  pixels: Pixels;
  /** Parte de la foto que quedó transparente (0 a 1). */
  removed: number;
  /** Zonas tocadas que no se parecen al fondo (no se quitaron). */
  ignoredZones: number;
};

export const TOLERANCE = { min: 4, max: 60, step: 1, initial: 18 } as const;
/** Por debajo de esta parte de los bordes con el mismo color, el fondo no es de un solo color. */
export const SOLID_CONFIDENCE = 0.6;
/** Lado máximo de la vista previa (rápida) y de la foto que se procesa al continuar. */
export const PREVIEW_MAX_SIDE = 512;
export const WORK_MAX_SIDE = 2048;

/** Franja de transición (ΔE) entre fondo y producto: ahí la transparencia es parcial. */
const SOFTNESS = 10;
/** Con «Quitar sombras», un píxel con al menos esta parte de la luz del fondo puede ser sombra. */
const SHADOW_FLOOR = 0.6;
const SHADOW_LIGHTNESS_WEIGHT = 0.2;
/** Cuánto del tono del fondo reflejado se quita en el borde del producto. */
const DESPILL = 0.7;
const DESPILL_RING = 2;

const LINEAR = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const labF = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 / 116) * t + 16 / 116);

export function rgbToLab({ r, g, b }: Rgb): Lab {
  const R = LINEAR[Math.round(r)]!;
  const G = LINEAR[Math.round(g)]!;
  const B = LINEAR[Math.round(b)]!;
  // sRGB → XYZ (D65), normalizado por el blanco de referencia
  const x = labF((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = labF(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = labF((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return { l: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

/** Lab de todos los píxeles (L, a, b seguidos). Se calcula una vez por foto. */
export function toLab(pixels: Pixels): Float32Array {
  const { data } = pixels;
  const n = data.length / 4;
  const lab = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const c = rgbToLab({ r: data[i * 4]!, g: data[i * 4 + 1]!, b: data[i * 4 + 2]! });
    lab[i * 3] = c.l;
    lab[i * 3 + 1] = c.a;
    lab[i * 3 + 2] = c.b;
  }
  return lab;
}

export const deltaE = (p: Lab, q: Lab) => Math.hypot(p.l - q.l, p.a - q.a, p.b - q.b);

/** Tamaño reducido (sin agrandar) para que el lado mayor no pase de `max`. */
export function fitSize(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Píxeles de una franja en los cuatro bordes (a lo sumo unos 6000, repartidos). */
function borderIndices({ width, height }: Pixels): number[] {
  const band = Math.max(1, Math.round(Math.min(width, height) * 0.02));
  const all: number[] = [];
  for (let y = 0; y < height; y++) {
    const edgeRow = y < band || y >= height - band;
    for (let x = 0; x < width; x++) {
      if (edgeRow || x < band || x >= width - band) all.push(y * width + x);
    }
  }
  const step = Math.max(1, Math.floor(all.length / 6000));
  return step === 1 ? all : all.filter((_, k) => k % step === 0);
}

const labAt = (lab: Float32Array, i: number): Lab => ({
  l: lab[i * 3]!,
  a: lab[i * 3 + 1]!,
  b: lab[i * 3 + 2]!,
});

function averageColor(pixels: Pixels, lab: Float32Array, indices: number[]): BackgroundColor {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const i of indices) {
    r += pixels.data[i * 4]!;
    g += pixels.data[i * 4 + 1]!;
    b += pixels.data[i * 4 + 2]!;
  }
  const n = Math.max(1, indices.length);
  const rgb = { r: r / n, g: g / n, b: b / n };
  return { rgb, lab: indices.length ? rgbToLab(rgb) : labAt(lab, 0) };
}

/**
 * Color del fondo: el más repetido en la franja de los bordes (agrupado en Lab). `confidence` es la
 * parte de los bordes que se parece a ese color: si es baja, el fondo no es de un solo color.
 */
export function detectBackground(pixels: Pixels, lab: Float32Array): Detection {
  const samples = borderIndices(pixels).filter((i) => pixels.data[i * 4 + 3]! >= 128);
  if (samples.length === 0) {
    return {
      color: { rgb: { r: 255, g: 255, b: 255 }, lab: { l: 100, a: 0, b: 0 } },
      confidence: 0,
    };
  }
  const buckets = new Map<string, number[]>();
  for (const i of samples) {
    const key = `${Math.round(lab[i * 3]! / 8)},${Math.round(lab[i * 3 + 1]! / 8)},${Math.round(lab[i * 3 + 2]! / 8)}`;
    const list = buckets.get(key);
    if (list) list.push(i);
    else buckets.set(key, [i]);
  }
  const top = [...buckets.values()].reduce((a, b) => (b.length > a.length ? b : a));
  const seed = averageColor(pixels, lab, top).lab;
  const near = samples.filter((i) => deltaE(labAt(lab, i), seed) <= 12);
  const color = averageColor(pixels, lab, near);
  const similar = samples.filter((i) => deltaE(labAt(lab, i), color.lab) <= 14).length;
  return { color, confidence: similar / samples.length };
}

/** Color de la foto en un punto (promedio de 3 × 3 píxeles), para elegir el fondo tocándolo. */
export function colorAt(pixels: Pixels, point: PhotoPoint): BackgroundColor {
  const cx = Math.min(pixels.width - 1, Math.max(0, Math.floor(point.x * pixels.width)));
  const cy = Math.min(pixels.height - 1, Math.max(0, Math.floor(point.y * pixels.height)));
  const indices: number[] = [];
  for (let y = Math.max(0, cy - 1); y <= Math.min(pixels.height - 1, cy + 1); y++) {
    for (let x = Math.max(0, cx - 1); x <= Math.min(pixels.width - 1, cx + 1); x++) {
      indices.push(y * pixels.width + x);
    }
  }
  return averageColor(pixels, new Float32Array(0), indices);
}

/** Diferencia de cada píxel con el fondo; con «Quitar sombras», lo más oscuro del mismo tono pesa poco. */
function distances(pixels: Pixels, lab: Float32Array, options: BackgroundOptions): Float32Array {
  const bg = options.color.lab;
  const n = pixels.width * pixels.height;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (pixels.data[i * 4 + 3]! < 128) continue; // ya transparente: cuenta como fondo
    const l = lab[i * 3]!;
    let dl = l - bg.l;
    let da = lab[i * 3 + 1]! - bg.a;
    let db = lab[i * 3 + 2]! - bg.b;
    if (options.removeShadows && dl < 0 && l >= bg.l * SHADOW_FLOOR && bg.l > 0) {
      // Una sombra conserva el tono del fondo con menos luz: a y b bajan en la misma proporción
      const k = l / bg.l;
      da = lab[i * 3 + 1]! - bg.a * k;
      db = lab[i * 3 + 2]! - bg.b * k;
      dl *= SHADOW_LIGHTNESS_WEIGHT;
    }
    out[i] = Math.sqrt(dl * dl + da * da + db * db);
  }
  return out;
}

/** Punto más parecido al fondo cerca de donde se tocó (los dedos no son precisos). */
function nearestSeed(width: number, height: number, d: Float32Array, point: PhotoPoint) {
  const radius = Math.max(2, Math.round(Math.max(width, height) * 0.01));
  const cx = Math.min(width - 1, Math.max(0, Math.floor(point.x * width)));
  const cy = Math.min(height - 1, Math.max(0, Math.floor(point.y * height)));
  let best = cy * width + cx;
  for (let y = Math.max(0, cy - radius); y <= Math.min(height - 1, cy + radius); y++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(width - 1, cx + radius); x++) {
      if (d[y * width + x]! < d[best]!) best = y * width + x;
    }
  }
  return best;
}

/**
 * Transparencia por color (1 = producto, 0 = fondo). Crece desde los bordes y las zonas tocadas por
 * los píxeles parecidos al fondo; los de la franja de transición quedan parciales y no siguen
 * creciendo, para no colarse en el producto.
 */
function growRegion(width: number, height: number, d: Float32Array, options: BackgroundOptions) {
  const n = width * height;
  const alpha = new Float32Array(n).fill(1);
  const state = new Uint8Array(n); // 0 sin visitar · 1 fondo · 2 transición
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  const tol = options.tolerance;
  const visit = (i: number) => {
    if (state[i] !== 0) return;
    const di = d[i]!;
    if (di <= tol) {
      state[i] = 1;
      alpha[i] = 0;
      queue[tail++] = i;
    } else if (di <= tol + SOFTNESS) {
      state[i] = 2;
      const t = (di - tol) / SOFTNESS;
      alpha[i] = t * t * (3 - 2 * t);
    }
  };
  for (let x = 0; x < width; x++) {
    visit(x);
    visit((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  let ignoredZones = 0;
  for (const zone of options.zones) {
    const seed = nearestSeed(width, height, d, zone);
    if (d[seed]! <= tol) visit(seed);
    else ignoredZones++;
  }
  while (head < tail) {
    const i = queue[head++]!;
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < n - width) visit(i + width);
  }
  return { alpha, state, ignoredZones };
}

/** Píxeles a `DESPILL_RING` píxeles o menos del fondo quitado (donde se refleja su tono). */
function nearRemoved(width: number, height: number, state: Uint8Array): Uint8Array {
  let ring = Uint8Array.from(state, (s) => (s !== 0 ? 1 : 0));
  for (let pass = 0; pass < DESPILL_RING; pass++) {
    const next = ring.slice();
    for (let i = 0; i < ring.length; i++) {
      if (ring[i]) continue;
      const x = i % width;
      if (
        (x > 0 && ring[i - 1]) ||
        (x < width - 1 && ring[i + 1]) ||
        (i >= width && ring[i - width]) ||
        (i < width * (height - 1) && ring[i + width])
      ) {
        next[i] = 1;
      }
    }
    ring = next;
  }
  return ring;
}

/**
 * Separa el color del producto del fondo en el contorno: en los píxeles parciales despeja la mezcla
 * (C = α·F + (1−α)·B) y, cerca del fondo, quita el tono del fondo que se refleja en el producto.
 * Con un fondo blanco o gris no hay tono que quitar.
 */
function despill(
  pixels: Pixels,
  out: Uint8ClampedArray,
  alpha: Float32Array,
  ring: Uint8Array,
  bg: Rgb,
) {
  const mean = (bg.r + bg.g + bg.b) / 3;
  const er = bg.r - mean;
  const eg = bg.g - mean;
  const eb = bg.b - mean;
  const e2 = er * er + eg * eg + eb * eb;
  const src = pixels.data;
  for (let i = 0; i < alpha.length; i++) {
    const a = alpha[i]!;
    if (a <= 0 || !ring[i]) continue;
    let r = src[i * 4]!;
    let g = src[i * 4 + 1]!;
    let b = src[i * 4 + 2]!;
    if (a < 1) {
      r = (r - (1 - a) * bg.r) / a;
      g = (g - (1 - a) * bg.g) / a;
      b = (b - (1 - a) * bg.b) / a;
    }
    if (e2 > 1) {
      const m = (r + g + b) / 3;
      const p = ((r - m) * er + (g - m) * eg + (b - m) * eb) / e2;
      if (p > 0) {
        r -= DESPILL * p * er;
        g -= DESPILL * p * eg;
        b -= DESPILL * p * eb;
      }
    }
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
  }
}

/** Suavizado del contorno: solo baja la transparencia en el borde (nunca devuelve fondo). */
function smoothEdges(width: number, height: number, alpha: Float32Array): Float32Array {
  const out = alpha.slice();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (alpha[i] === 0) continue;
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= width || yy >= height) continue;
          sum += alpha[yy * width + xx]!;
          count++;
        }
      }
      out[i] = Math.min(alpha[i]!, (alpha[i]! + sum / count) / 2);
    }
  }
  return out;
}

export function removeBackground(
  pixels: Pixels,
  lab: Float32Array,
  options: BackgroundOptions,
): BackgroundResult {
  const { width, height } = pixels;
  const d = distances(pixels, lab, options);
  const { alpha, state, ignoredZones } = growRegion(width, height, d, options);
  const data = new Uint8ClampedArray(pixels.data);
  despill(pixels, data, alpha, nearRemoved(width, height, state), options.color.rgb);
  const smooth = smoothEdges(width, height, alpha);
  let removed = 0;
  for (let i = 0; i < smooth.length; i++) {
    const a = smooth[i]! < 0.04 ? 0 : smooth[i]!;
    data[i * 4 + 3] = Math.round(Math.min(pixels.data[i * 4 + 3]!, a * 255));
    if (a < 0.5) removed++;
  }
  return { pixels: { width, height, data }, removed: removed / smooth.length, ignoredZones };
}

/** Nombre del color para anunciarlo («Fondo detectado: verde»). */
export function colorName({ l, a, b }: Lab): string {
  const chroma = Math.hypot(a, b);
  if (chroma < 12) return l > 85 ? 'blanco' : l < 25 ? 'negro' : 'gris';
  const hue = (Math.atan2(b, a) * 180) / Math.PI + (b < 0 ? 360 : 0);
  if (hue < 50 || hue >= 345) return l > 70 ? 'rosado' : 'rojo';
  if (hue < 75) return l < 55 ? 'café' : 'naranja';
  if (hue < 110) return l < 55 ? 'café' : 'amarillo';
  if (hue < 190) return 'verde';
  if (hue < 250) return 'celeste';
  if (hue < 310) return 'azul';
  return 'morado';
}
