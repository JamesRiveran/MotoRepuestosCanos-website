// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CATEGORY_PATHS } from './categories.ts';
import { classifierSlugs, classify } from './classify.ts';
import { extractColors, extractSize, helmetCategory } from './helmets.ts';
import { normalizeText } from './normalize.ts';

describe('classify', () => {
  it('ubica repuestos por palabras clave en el árbol de la base', () => {
    expect(classify('Llanta  275-18  doble proposito  P57  TT  Kingstone')).toBe(
      'llantas-y-ruedas--llantas',
    );
    expect(classify('Bujía NGK CR7HSA')).toBe('sistema-electrico--encendido');
    expect(classify('Batería de gel YTX4L-BS HYT')).toBe('sistema-electrico--baterias');
    expect(classify('Pastillas de freno FA135')).toBe('frenos--pastillas-y-zapatas');
    expect(classify('Discos clutch ZS/XL/CGL THUNDER')).toBe('transmision--clutch');
    expect(classify('Mufla completa Katana SMX200 GX')).toBe('escape');
    expect(classify('Aceite Motul 3000 20W50 4T')).toBe('lubricantes-y-quimicos');
    expect(classify('Guante THOR/ROCKSTAR L/XL')).toBe('equipo-del-motociclista--guantes');
    expect(classify('Espejo Retrovisor XR150L TORNADO')).toBe('controles-y-manubrio--espejos');
    expect(classify('Tornillo M6 x 20')).toBe('tornilleria');
  });

  it('lo que no reconoce va a «Otros repuestos»', () => {
    expect(classify('Hule base tanque XR150L')).toBe('otros-repuestos');
    expect(classify('Cosa desconocida')).toBe('otros-repuestos');
  });

  it('los cascos van a Cascos según el tipo del nombre, o a la sección si no lo dice', () => {
    expect(classify('Casco HRO MX-03 PROOP CROSS AZUL/AMARILLO XL')).toBe('cascos--cross');
    expect(classify('Casco BLD-M65 Pistero UNDER NEGRO ROJO L')).toBe('cascos--pisteros');
    expect(classify('Casco BLD-162 Modular Negro/Rojo L')).toBe('cascos--modulares');
    expect(classify('Casco BLD-203 Abierto Negro Brillante L')).toBe('cascos--abiertos');
    expect(classify('Casco NIÑO BLD-801 SPIDER NEGRO ROJO L')).toBe('cascos--ninos');
    expect(classify('Casco LS2 RAPID CODEX NEGRO ROJO MATE  M')).toBe('cascos');
  });

  it('un casco de niño tipo cross va a «Niños y juveniles»', () => {
    expect(helmetCategory(normalizeText('Casco BLD 818 NINO/JUVENIL CROSS NEGRO'))).toBe(
      'cascos--ninos',
    );
  });

  it('visores e intercomunicadores van a sus accesorios; la mirilla de aceite no', () => {
    expect(classify('VISOR PARA CASCO 815 COLORES')).toBe('cascos--visores-y-accesorios');
    expect(classify('Intercomunicador BLUETOOTH LS2 ARIDE')).toBe('cascos--visores-y-accesorios');
    expect(classify('Espejo Retrovisor Punta Manivela VINI')).toBe('controles-y-manubrio--espejos');
    expect(classify('Visor Aceite ZS Motos chinas')).toBe('otros-repuestos');
  });

  it('todos los destinos existen en el árbol de categorías', () => {
    for (const slug of classifierSlugs()) expect(CATEGORY_PATHS.has(slug), slug).toBe(true);
  });
});

describe('talla y colores de cascos', () => {
  const t = normalizeText;

  it('toma la talla cuando hay una sola', () => {
    expect(extractSize(t('Casco LS2 RAPID NEGRO M'))).toBe('M');
    expect(extractSize(t('Casco FTS CH828 GRIS TALLA S DES10'))).toBe('S');
    expect(extractSize(t('Casco X 2XL'))).toBe('XXL');
    expect(extractSize(t('Casco X XXXL'))).toBe('3XL');
  });

  it('sin talla o con dos tallas distintas no adivina', () => {
    expect(extractSize(t('Casco BLD Pistero negro'))).toBeNull();
    expect(extractSize(t('Casco X L/XL'))).toBeNull();
    expect(extractSize(t('Casco LS2 FF802'))).toBeNull();
  });

  it('normaliza colores, quita repetidos y respeta el orden', () => {
    expect(extractColors(t('Casco BLD819-5 CROSS MATE NEGRO/GRIS M'))).toEqual(['Negro', 'Gris']);
    expect(extractColors(t('Casco NINO BLD-801 DARK HERO Morado Amarilo L'))).toEqual([
      'Morado',
      'Amarillo',
    ]);
    expect(extractColors(t('Casco HRO 511 PISTERO NEGRO MATE NEGRO M'))).toEqual(['Negro']);
    expect(extractColors(t('Casco CUTE CAT BLANCO BRILLO PINK S'))).toEqual(['Blanco', 'Rosado']);
  });
});
