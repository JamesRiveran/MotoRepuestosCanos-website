/**
 * Encuadre de la foto del producto en el cuadrado de la tarjeta (1:1).
 *
 * El encuadre se describe en píxeles de la foto original: un cuadrado de lado `cropSide` centrado en
 * (`centerX`, `centerY`). Con zoom 1 el cuadrado mide lo mismo que el lado menor de la foto (la
 * llena sin márgenes); al acercar, el lado se achica. «Mostrar completa» permite alejar hasta que la
 * foto entera quepa en el cuadrado: lo que sobra queda transparente.
 */

export type ImageSize = { width: number; height: number };

export type Crop = {
  /** 1 = el lado menor de la foto llena el cuadrado. */
  zoom: number;
  /** Centro del cuadrado, en píxeles de la foto. */
  centerX: number;
  centerY: number;
  /** Permite alejar hasta ver la foto entera, con márgenes transparentes. */
  showWhole: boolean;
};

/** Punto del marco relativo a su centro: -0,5 (borde izquierdo o superior) a 0,5. */
export type FramePoint = { x: number; y: number };

/** Lado máximo de la imagen que se sube (px). Si el encuadre es más chico, no se agranda. */
export const CROP_OUTPUT_MAX = 1200;
export const MAX_ZOOM = 4;
/** Factor de cada paso de zoom con botones o teclado. */
export const ZOOM_STEP = 1.1;
/** Desplazamiento con las flechas, en píxeles de pantalla (con Mayús, el largo). */
export const KEY_PAN = 10;
export const KEY_PAN_LONG = 50;

const CENTER: FramePoint = { x: 0, y: 0 };

const shortSide = (image: ImageSize) => Math.min(image.width, image.height);
const longSide = (image: ImageSize) => Math.max(image.width, image.height);

/** Zoom mínimo: 1 llena el cuadrado; con «Mostrar completa», la foto entera cabe. */
export function minZoom(image: ImageSize, showWhole: boolean): number {
  return showWhole ? shortSide(image) / longSide(image) : 1;
}

/** Lado del cuadrado encuadrado, en píxeles de la foto. */
export function cropSide(image: ImageSize, crop: Pick<Crop, 'zoom'>): number {
  return shortSide(image) / crop.zoom;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Si el cuadrado cabe en la foto, no la deja salir del marco; si no cabe, la centra. */
function clampAxis(center: number, side: number, length: number): number {
  return side >= length ? length / 2 : clamp(center, side / 2, length - side / 2);
}

/** Lleva el encuadre a un estado válido: zoom dentro de los límites y la foto cubriendo el marco. */
export function clampCrop(image: ImageSize, crop: Crop): Crop {
  const zoom = clamp(crop.zoom, minZoom(image, crop.showWhole), MAX_ZOOM);
  const side = cropSide(image, { zoom });
  return {
    zoom,
    centerX: clampAxis(crop.centerX, side, image.width),
    centerY: clampAxis(crop.centerY, side, image.height),
    showWhole: crop.showWhole,
  };
}

/** Encuadre inicial: el cuadrado más grande posible, centrado. */
export function initialCrop(image: ImageSize): Crop {
  return { zoom: 1, centerX: image.width / 2, centerY: image.height / 2, showWhole: false };
}

/**
 * Cambia el zoom dejando quieto el punto `focus` del marco (el puntero, el centro de un pellizco o
 * el centro del marco).
 */
export function zoomAt(image: ImageSize, crop: Crop, zoom: number, focus = CENTER): Crop {
  const before = cropSide(image, crop);
  const nextZoom = clamp(zoom, minZoom(image, crop.showWhole), MAX_ZOOM);
  const after = cropSide(image, { zoom: nextZoom });
  const pointX = crop.centerX + focus.x * before;
  const pointY = crop.centerY + focus.y * before;
  return clampCrop(image, {
    ...crop,
    zoom: nextZoom,
    centerX: pointX - focus.x * after,
    centerY: pointY - focus.y * after,
  });
}

/** Acerca (factor > 1) o aleja (factor < 1). */
export function zoomBy(image: ImageSize, crop: Crop, factor: number, focus = CENTER): Crop {
  return zoomAt(image, crop, crop.zoom * factor, focus);
}

/**
 * Mueve la foto `dx`, `dy` píxeles de pantalla dentro de un marco de `frameSize` píxeles
 * (arrastrar a la derecha muestra lo que está a la izquierda).
 */
export function panBy(
  image: ImageSize,
  crop: Crop,
  dx: number,
  dy: number,
  frameSize: number,
): Crop {
  if (frameSize <= 0) return crop;
  const scale = cropSide(image, crop) / frameSize;
  return clampCrop(image, {
    ...crop,
    centerX: crop.centerX - dx * scale,
    centerY: crop.centerY - dy * scale,
  });
}

/** Encender «Mostrar completa» encaja la foto entera; apagarla vuelve a llenar el cuadrado. */
export function setShowWhole(image: ImageSize, crop: Crop, showWhole: boolean): Crop {
  if (showWhole) {
    return {
      zoom: minZoom(image, true),
      centerX: image.width / 2,
      centerY: image.height / 2,
      showWhole: true,
    };
  }
  return clampCrop(image, { ...crop, showWhole: false });
}

/** El encuadre deja partes del cuadrado sin foto (quedarán transparentes). */
export function hasMargins(image: ImageSize, crop: Crop): boolean {
  const side = cropSide(image, crop);
  const tolerance = 0.5;
  return side > image.width + tolerance || side > image.height + tolerance;
}

/** Lado de la imagen que se sube: 1200 px, o el del encuadre si es menor (nunca se agranda). */
export function outputSize(image: ImageSize, crop: Crop): number {
  return Math.max(1, Math.round(Math.min(CROP_OUTPUT_MAX, cropSide(image, crop))));
}

/** Argumentos de `drawImage` (origen en la foto, destino en el lienzo cuadrado de `size`). */
export type DrawParams = {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
};

/** Qué parte de la foto se dibuja y dónde, en un lienzo cuadrado de `size` píxeles. */
export function drawParams(image: ImageSize, crop: Crop, size: number): DrawParams {
  const side = cropSide(image, crop);
  const left = crop.centerX - side / 2;
  const top = crop.centerY - side / 2;
  const sx = Math.max(0, left);
  const sy = Math.max(0, top);
  const sw = Math.min(image.width, left + side) - sx;
  const sh = Math.min(image.height, top + side) - sy;
  const k = size / side;
  return { sx, sy, sw, sh, dx: (sx - left) * k, dy: (sy - top) * k, dw: sw * k, dh: sh * k };
}

/** Posición y tamaño de la foto dentro del marco, en porcentajes del marco (para pintarla). */
export function displayBox(image: ImageSize, crop: Crop) {
  const side = cropSide(image, crop);
  const percent = (value: number) => (value / side) * 100;
  return {
    left: percent(side / 2 - crop.centerX),
    top: percent(side / 2 - crop.centerY),
    width: percent(image.width),
    height: percent(image.height),
  };
}

/** Zoom para mostrar y anunciar: «150 %». */
export function zoomLabel(zoom: number): string {
  return `${Math.round(zoom * 100)} %`;
}
