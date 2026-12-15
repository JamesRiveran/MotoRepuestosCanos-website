import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { KEY_PAN, KEY_PAN_LONG, ZOOM_STEP, type FramePoint } from '../model';

export type CropGestureActions = {
  /** Mueve la foto en píxeles de pantalla, con un cuadro de recorte de `frameSize` píxeles. */
  pan: (dx: number, dy: number, frameSize: number) => void;
  /** Acerca o aleja por un factor, dejando quieto `focus`. */
  zoom: (factor: number, focus?: FramePoint) => void;
};

type Point = { x: number; y: number };

const WHEEL_SENSITIVITY = 0.0015;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Punto de la pantalla relativo al centro del cuadro (-0,5 a 0,5 dentro; más allá, afuera). */
function toFramePoint(frame: HTMLElement | null, point: Point): FramePoint {
  const box = frame?.getBoundingClientRect();
  if (!box || box.width === 0) return { x: 0, y: 0 };
  return {
    x: (point.x - box.left) / box.width - 0.5,
    y: (point.y - box.top) / box.height - 0.5,
  };
}

const frameSize = (frame: HTMLElement | null) => frame?.getBoundingClientRect().width ?? 0;

/**
 * Gestos del encuadre, en toda el área de la foto (no solo dentro del cuadro): arrastrar con mouse
 * o un dedo, pellizcar con dos dedos, la rueda del mouse (acerca hacia el puntero) y el teclado
 * (flechas mueven; + y - acercan y alejan).
 *
 * Safari en iPhone: además de `touch-action: none` (CSS), se cancelan `touchmove` y los eventos
 * `gesture*` propios de Safari, para que la página ni el diálogo se desplacen ni hagan zoom mientras
 * se encuadra.
 */
export function useCropGestures(actions: CropGestureActions) {
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const actionsRef = useRef(actions);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  // Se escuchan a mano: React registra la rueda y touchmove como pasivos y no deja cancelarlos
  useEffect(() => {
    if (!area) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const focus = toFramePoint(frameRef.current, { x: event.clientX, y: event.clientY });
      actionsRef.current.zoom(Math.exp(-event.deltaY * WHEEL_SENSITIVITY), focus);
    };
    const cancel = (event: Event) => event.preventDefault();
    const blocking = { passive: false } as const;
    area.addEventListener('wheel', onWheel, blocking);
    area.addEventListener('touchmove', cancel, blocking);
    for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
      area.addEventListener(type, cancel, blocking);
    }
    return () => {
      area.removeEventListener('wheel', onWheel);
      area.removeEventListener('touchmove', cancel);
      for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
        area.removeEventListener(type, cancel);
      }
    };
  }, [area]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const size = frameSize(frameRef.current);
    const current = { x: event.clientX, y: event.clientY };
    const others = [...pointers.current].filter(([id]) => id !== event.pointerId);
    pointers.current.set(event.pointerId, current);

    if (others.length === 0) {
      actionsRef.current.pan(current.x - previous.x, current.y - previous.y, size);
      return;
    }
    // Pellizco: zoom por el cambio de distancia, hacia el punto medio, y movimiento del punto medio
    const other = others[0]![1];
    const before = distance(previous, other);
    if (before > 0) {
      const focus = toFramePoint(frameRef.current, middle(current, other));
      actionsRef.current.zoom(distance(current, other) / before, focus);
    }
    const from = middle(previous, other);
    const to = middle(current, other);
    actionsRef.current.pan(to.x - from.x, to.y - from.y, size);
  };

  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? KEY_PAN_LONG : KEY_PAN;
    const size = frameSize(frameRef.current);
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (move) actionsRef.current.pan(move[0], move[1], size);
    else if (event.key === '+' || event.key === '=') actionsRef.current.zoom(ZOOM_STEP);
    else if (event.key === '-' || event.key === '_') actionsRef.current.zoom(1 / ZOOM_STEP);
    else return;
    event.preventDefault();
  };

  return {
    /** Área que recibe los gestos (la foto completa). */
    ref: setArea,
    /** El cuadro de recorte: da la escala del arrastre y el punto fijo del zoom. */
    frameRef,
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
    onKeyDown,
  };
}

export type CropFrameBindings = ReturnType<typeof useCropGestures>;
