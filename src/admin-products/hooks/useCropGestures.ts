import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { KEY_PAN, KEY_PAN_LONG, ZOOM_STEP, type FramePoint } from '../model';

export type CropGestureActions = {
  /** Mueve la foto en píxeles de pantalla dentro de un marco de `frameSize` píxeles. */
  pan: (dx: number, dy: number, frameSize: number) => void;
  /** Acerca o aleja por un factor, dejando quieto `focus`. */
  zoom: (factor: number, focus?: FramePoint) => void;
};

type Point = { x: number; y: number };

const WHEEL_SENSITIVITY = 0.0015;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Punto de la pantalla relativo al centro del marco (-0,5 a 0,5). */
function toFramePoint(frame: HTMLElement, point: Point): FramePoint {
  const box = frame.getBoundingClientRect();
  if (box.width === 0) return { x: 0, y: 0 };
  return {
    x: (point.x - box.left) / box.width - 0.5,
    y: (point.y - box.top) / box.height - 0.5,
  };
}

/**
 * Gestos del marco de encuadre: arrastrar con mouse o un dedo, pellizcar con dos dedos, la rueda
 * del mouse (acerca hacia el puntero) y el teclado (flechas mueven; + y - acercan y alejan).
 */
export function useCropGestures(actions: CropGestureActions) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const actionsRef = useRef(actions);

  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  // La rueda se escucha a mano: React la registra como pasiva y no deja cancelar el desplazamiento
  useEffect(() => {
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const focus = toFramePoint(frame, { x: event.clientX, y: event.clientY });
      actionsRef.current.zoom(Math.exp(-event.deltaY * WHEEL_SENSITIVITY), focus);
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [frame]);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const element = event.currentTarget;
    const size = element.getBoundingClientRect().width;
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
      const focus = toFramePoint(element, middle(current, other));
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
    const size = event.currentTarget.getBoundingClientRect().width;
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
    ref: setFrame,
    onPointerDown,
    onPointerMove,
    onPointerUp: onPointerEnd,
    onPointerCancel: onPointerEnd,
    onKeyDown,
  };
}

export type CropFrameBindings = ReturnType<typeof useCropGestures>;
