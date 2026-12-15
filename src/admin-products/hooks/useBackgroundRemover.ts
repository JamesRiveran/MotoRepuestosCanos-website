import { useDeferredValue, useMemo, useState } from 'react';
import {
  colorAt,
  colorName,
  detectBackground,
  PREVIEW_MAX_SIDE,
  removeBackground,
  SOLID_CONFIDENCE,
  toLab,
  TOLERANCE,
  type BackgroundColor,
  type BackgroundOptions,
  type Detection,
  type Pixels,
  type PhotoPoint,
} from '../model';
import type { LoadedImage } from './load-image';
import { readPixels } from './read-pixels';

export type BackgroundTool = 'none' | 'color' | 'zone';
export type BackgroundView = 'after' | 'before';
export type BackgroundBackdrop = 'checker' | 'light' | 'dark';

type Preview = { pixels: Pixels; lab: Float32Array; detection: Detection } | null;
type Settings = {
  tolerance: number;
  removeShadows: boolean;
  zones: PhotoPoint[];
  color: BackgroundColor | null;
  tool: BackgroundTool;
  view: BackgroundView;
  backdrop: BackgroundBackdrop;
  cursor: PhotoPoint;
  /** Lo último que hizo el administrador, para anunciarlo. */
  last: { kind: 'color' | 'zone' | 'undo'; ignoredBefore: number } | null;
};
type Session = { image: LoadedImage; preview: Preview; settings: Settings };

const INITIAL: Settings = {
  tolerance: TOLERANCE.initial,
  removeShadows: false,
  zones: [],
  color: null,
  tool: 'none',
  view: 'after',
  backdrop: 'checker',
  cursor: { x: 0.5, y: 0.5 },
  last: null,
};

function preparePreview(image: LoadedImage): Preview {
  try {
    const pixels = readPixels(image, PREVIEW_MAX_SIDE);
    const lab = toLab(pixels);
    return { pixels, lab, detection: detectBackground(pixels, lab) };
  } catch {
    return null;
  }
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Paso «Quitar fondo» (requerimientos v2.12): detecta el color del fondo, arma la vista previa
 * sobre la foto reducida (rápida) con la tolerancia, las sombras y las zonas tocadas, y prepara las
 * opciones con que se procesa la foto completa al continuar. Empieza de nuevo con cada foto.
 */
export function useBackgroundRemover(image: LoadedImage | null) {
  const [session, setSession] = useState<Session | null>(null);
  // Cada foto nueva arranca con su detección (estado derivado de la foto, sin efecto)
  const current = session && session.image === image ? session : null;
  if (image && !current) setSession({ image, preview: preparePreview(image), settings: INITIAL });
  const preview = current?.preview ?? null;
  const settings = current?.settings ?? INITIAL;

  const update = (change: (s: Settings) => Partial<Settings>) =>
    setSession((s) => (s ? { ...s, settings: { ...s.settings, ...change(s.settings) } } : s));

  const { color, tolerance, removeShadows, zones } = settings;
  const options = useMemo<BackgroundOptions | null>(
    () =>
      preview ? { color: color ?? preview.detection.color, tolerance, removeShadows, zones } : null,
    [preview, color, tolerance, removeShadows, zones],
  );
  const deferred = useDeferredValue(options);
  const result = useMemo(
    () => (preview && deferred ? removeBackground(preview.pixels, preview.lab, deferred) : null),
    [preview, deferred],
  );

  const applyAt = (point: PhotoPoint) => {
    if (!preview || settings.tool === 'none') return;
    if (settings.tool === 'color') {
      const color = colorAt(preview.pixels, point);
      update(() => ({ color, zones: [], tool: 'none', last: { kind: 'color', ignoredBefore: 0 } }));
    } else {
      update((s) => ({
        zones: [...s.zones, point],
        last: { kind: 'zone', ignoredBefore: result?.ignoredZones ?? 0 },
      }));
    }
  };

  const colorText = options ? colorName(options.color.lab) : '';
  return {
    ready: preview !== null && result !== null,
    failed: image !== null && current !== null && preview === null,
    size: preview ? { width: preview.pixels.width, height: preview.pixels.height } : null,
    shown: settings.view === 'before' ? (preview?.pixels ?? null) : (result?.pixels ?? null),
    options,
    color: options?.color.rgb ?? null,
    colorText,
    tolerance: settings.tolerance,
    removeShadows: settings.removeShadows,
    tool: settings.tool,
    view: settings.view,
    backdrop: settings.backdrop,
    cursor: settings.cursor,
    canUndo: settings.zones.length > 0,
    status: statusText(preview, settings, result?.ignoredZones ?? 0, colorText),
    setTolerance: (tolerance: number) => update(() => ({ tolerance })),
    setRemoveShadows: (removeShadows: boolean) => update(() => ({ removeShadows })),
    toggleTool: (tool: Exclude<BackgroundTool, 'none'>) =>
      update((s) => ({ tool: s.tool === tool ? 'none' : tool })),
    setView: (view: BackgroundView) => update(() => ({ view })),
    setBackdrop: (backdrop: BackgroundBackdrop) => update(() => ({ backdrop })),
    moveCursor: (dx: number, dy: number) =>
      update((s) => ({ cursor: { x: clamp(s.cursor.x + dx), y: clamp(s.cursor.y + dy) } })),
    applyAt,
    applyAtCursor: () => applyAt(settings.cursor),
    undo: () =>
      update((s) => ({ zones: s.zones.slice(0, -1), last: { kind: 'undo', ignoredBefore: 0 } })),
  };
}

function statusText(preview: Preview, s: Settings, ignored: number, color: string): string {
  if (!preview) return '';
  if (s.last?.kind === 'color') return `Color del fondo: ${color}.`;
  if (s.last?.kind === 'undo') return 'Se deshizo la última zona.';
  if (s.last?.kind === 'zone') {
    return ignored > s.last.ignoredBefore
      ? 'Esa zona no se parece al color del fondo. Sube la tolerancia o toca más cerca del fondo.'
      : 'Zona quitada.';
  }
  return preview.detection.confidence >= SOLID_CONFIDENCE
    ? `Fondo detectado: ${color}.`
    : 'No encontramos un fondo de un solo color. Toca el fondo para elegir su color o mantén el fondo.';
}

export type BackgroundRemoverController = ReturnType<typeof useBackgroundRemover>;
