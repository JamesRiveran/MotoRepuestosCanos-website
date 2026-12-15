import { describe, expect, it } from 'vitest';
import {
  clampCrop,
  CROP_OUTPUT_MAX,
  cropSide,
  displayBox,
  drawParams,
  hasMargins,
  initialCrop,
  MAX_ZOOM,
  minZoom,
  outputSize,
  panBy,
  setShowWhole,
  zoomAt,
  zoomBy,
  zoomLabel,
  type Crop,
} from './crop';

const wide = { width: 2000, height: 1000 }; // un escape: más ancho que alto
const tall = { width: 600, height: 1800 };
const small = { width: 800, height: 500 };

describe('encuadre inicial', () => {
  it('llena el cuadrado con el lado menor, centrado y sin márgenes', () => {
    const crop = initialCrop(wide);
    expect(crop).toEqual({ zoom: 1, centerX: 1000, centerY: 500, showWhole: false });
    expect(cropSide(wide, crop)).toBe(1000);
    expect(hasMargins(wide, crop)).toBe(false);
  });

  it('pinta la foto desbordando el marco a los lados', () => {
    expect(displayBox(wide, initialCrop(wide))).toEqual({
      left: -50,
      top: 0,
      width: 200,
      height: 100,
    });
  });
});

describe('zoom', () => {
  it('no baja de 1 sin «Mostrar completa» ni pasa del máximo', () => {
    const crop = initialCrop(wide);
    expect(zoomAt(wide, crop, 0.3).zoom).toBe(1);
    expect(zoomAt(wide, crop, 99).zoom).toBe(MAX_ZOOM);
    expect(minZoom(wide, false)).toBe(1);
  });

  it('acercar achica el cuadrado y deja quieto el punto bajo el puntero', () => {
    const crop = initialCrop(wide);
    const focus = { x: 0.5, y: -0.5 }; // esquina superior derecha del marco
    const zoomed = zoomAt(wide, crop, 2, focus);
    expect(cropSide(wide, zoomed)).toBe(500);
    // La esquina superior derecha seguía en (1500, 0) de la foto
    expect(zoomed.centerX + 0.5 * 500).toBe(1500);
    expect(zoomed.centerY - 0.5 * 500).toBe(0);
  });

  it('alejar no deja ver fuera de la foto', () => {
    const zoomed = { ...initialCrop(wide), zoom: 2, centerX: 1750, centerY: 250 };
    const back = zoomBy(wide, zoomed, 1 / 2);
    expect(back.zoom).toBe(1);
    expect(back.centerY).toBe(500); // con zoom 1 solo cabe centrado en vertical
    expect(back.centerX).toBe(1500); // y como máximo hasta el borde derecho
  });

  it('se lee en porcentaje', () => {
    expect(zoomLabel(1)).toBe('100 %');
    expect(zoomLabel(1.234)).toBe('123 %');
  });
});

describe('mover', () => {
  it('arrastrar a la derecha muestra lo que está a la izquierda, sin pasarse del borde', () => {
    const crop = initialCrop(wide);
    // Marco de 400 px en pantalla = 1000 px de la foto: 40 px de pantalla son 100 de la foto
    expect(panBy(wide, crop, 40, 0, 400).centerX).toBe(900);
    expect(panBy(wide, crop, 4000, 0, 400).centerX).toBe(500);
    expect(panBy(wide, crop, -4000, 0, 400).centerX).toBe(1500);
  });

  it('no se mueve en el eje donde la foto mide lo mismo que el cuadrado', () => {
    expect(panBy(wide, initialCrop(wide), 0, 80, 400).centerY).toBe(500);
  });

  it('un marco sin tamaño no cambia nada', () => {
    const crop = initialCrop(wide);
    expect(panBy(wide, crop, 10, 10, 0)).toBe(crop);
  });
});

describe('Mostrar completa', () => {
  it('encaja la foto entera y deja márgenes transparentes', () => {
    const crop = setShowWhole(wide, { ...initialCrop(wide), zoom: 3 }, true);
    expect(crop).toEqual({ zoom: 0.5, centerX: 1000, centerY: 500, showWhole: true });
    expect(cropSide(wide, crop)).toBe(2000);
    expect(hasMargins(wide, crop)).toBe(true);
    expect(displayBox(wide, crop)).toEqual({ left: 0, top: 25, width: 100, height: 50 });
  });

  it('funciona con fotos altas (manubrios en vertical)', () => {
    const crop = setShowWhole(tall, initialCrop(tall), true);
    expect(cropSide(tall, crop)).toBe(1800);
    const box = displayBox(tall, crop);
    expect(box.left).toBeCloseTo(100 / 3);
    expect(box.width).toBeCloseTo(100 / 3);
    expect([box.top, box.height]).toEqual([0, 100]);
  });

  it('la foto queda centrada en el eje con margen y se puede acercar hasta llenar', () => {
    const crop = setShowWhole(wide, initialCrop(wide), true);
    const moved = panBy(wide, crop, 0, 100, 400);
    expect(moved.centerY).toBe(500);
    const filled = zoomAt(wide, crop, 1);
    expect(hasMargins(wide, filled)).toBe(false);
  });

  it('apagarla vuelve a llenar el cuadrado', () => {
    const whole = setShowWhole(wide, initialCrop(wide), true);
    const off = setShowWhole(wide, whole, false);
    expect(off).toEqual({ zoom: 1, centerX: 1000, centerY: 500, showWhole: false });
  });

  it('en una foto cuadrada no deja márgenes', () => {
    const square = { width: 900, height: 900 };
    expect(hasMargins(square, setShowWhole(square, initialCrop(square), true))).toBe(false);
  });
});

describe('imagen que se sube', () => {
  it('mide 1200 × 1200 o menos, sin agrandar fotos chicas', () => {
    const phone = { width: 4032, height: 3024 };
    expect(outputSize(phone, initialCrop(phone))).toBe(CROP_OUTPUT_MAX);
    expect(outputSize(wide, initialCrop(wide))).toBe(1000);
    expect(outputSize(small, initialCrop(small))).toBe(500);
    expect(outputSize(small, setShowWhole(small, initialCrop(small), true))).toBe(800);
    expect(outputSize(wide, zoomAt(wide, initialCrop(wide), 4))).toBe(250);
  });

  it('dibuja solo la parte encuadrada, llenando el lienzo', () => {
    const crop = { ...initialCrop(wide), centerX: 600 };
    expect(drawParams(wide, crop, 1200)).toEqual({
      sx: 100,
      sy: 0,
      sw: 1000,
      sh: 1000,
      dx: 0,
      dy: 0,
      dw: 1200,
      dh: 1200,
    });
  });

  it('con «Mostrar completa» dibuja la foto entera centrada y deja el resto transparente', () => {
    const crop = setShowWhole(wide, initialCrop(wide), true);
    expect(drawParams(wide, crop, 1200)).toEqual({
      sx: 0,
      sy: 0,
      sw: 2000,
      sh: 1000,
      dx: 0,
      dy: 300,
      dw: 1200,
      dh: 600,
    });
  });

  it('un encuadre inválido se corrige antes de dibujar', () => {
    const fixed = clampCrop(wide, { zoom: 0.1, centerX: -50, centerY: 9999, showWhole: false });
    expect(fixed).toEqual({ zoom: 1, centerX: 500, centerY: 500, showWhole: false });
  });
});

describe('la foto siempre cubre el cuadro', () => {
  // Generador pseudoaleatorio con semilla: la prueba es repetible
  function random(seed: number) {
    let state = seed;
    return () => {
      state = (state * 1664525 + 1013904223) % 4294967296;
      return state / 4294967296;
    };
  }

  const covers = (image: { width: number; height: number }, crop: Crop) => {
    const side = cropSide(image, crop);
    const eps = 1e-6;
    return (
      crop.centerX - side / 2 >= -eps &&
      crop.centerY - side / 2 >= -eps &&
      crop.centerX + side / 2 <= image.width + eps &&
      crop.centerY + side / 2 <= image.height + eps
    );
  };

  it.each([
    ['horizontal', { width: 4032, height: 3024 }],
    ['vertical', { width: 3024, height: 4032 }],
    ['muy alargada', { width: 3000, height: 400 }],
    ['cuadrada', { width: 1000, height: 1000 }],
  ])('foto %s: 2000 arrastres y zooms al azar nunca dejan espacio vacío', (_, image) => {
    const next = random(42);
    let crop = initialCrop(image);
    for (let i = 0; i < 2000; i++) {
      const focus = { x: next() * 2 - 1, y: next() * 2 - 1 }; // también fuera del cuadro
      crop =
        next() < 0.5
          ? panBy(image, crop, (next() - 0.5) * 800, (next() - 0.5) * 800, 300)
          : zoomBy(image, crop, 0.5 + next() * 1.5, focus);
      expect(covers(image, crop)).toBe(true);
      expect(hasMargins(image, crop)).toBe(false);
    }
  });

  it('al abrir, una foto horizontal se mueve a los lados y una vertical arriba y abajo, sin zoom', () => {
    const horizontal = { width: 4032, height: 3024 };
    const h = panBy(horizontal, initialCrop(horizontal), 100, 100, 300);
    expect(h.zoom).toBe(1);
    expect(h.centerX).toBeLessThan(2016);
    expect(h.centerY).toBe(1512);

    const vertical = { width: 3024, height: 4032 };
    const v = panBy(vertical, initialCrop(vertical), 100, 100, 300);
    expect(v.centerX).toBe(1512);
    expect(v.centerY).toBeLessThan(2016);
  });

  it('se detiene en el borde: arrastrar de más deja la foto pegada al borde del cuadro', () => {
    const image = { width: 4032, height: 3024 };
    const crop = panBy(image, initialCrop(image), 10_000, 0, 300);
    expect(crop.centerX - cropSide(image, crop) / 2).toBe(0);
  });
});
