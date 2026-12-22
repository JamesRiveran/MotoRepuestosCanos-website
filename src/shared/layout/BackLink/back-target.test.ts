import { describe, expect, it } from 'vitest';
import { BACK_TEXTS, backTo, hasInAppHistory, HOME_BACK, resolveBack } from './back-target';

describe('hasInAppHistory', () => {
  it('es verdadero solo si el router numeró una entrada anterior del sitio (idx > 0)', () => {
    expect(hasInAppHistory({ usr: null, key: 'a1', idx: 1 })).toBe(true);
    expect(hasInAppHistory({ usr: null, key: 'a1', idx: 7 })).toBe(true);
  });

  it('entrada directa (enlace de WhatsApp, Google) o estado ajeno: no hay a dónde volver dentro del sitio', () => {
    expect(hasInAppHistory({ usr: null, key: 'default', idx: 0 })).toBe(false);
    expect(hasInAppHistory(null)).toBe(false);
    expect(hasInAppHistory(undefined)).toBe(false);
    expect(hasInAppHistory('texto')).toBe(false);
    expect(hasInAppHistory({ idx: '3' })).toBe(false);
    expect(hasInAppHistory({ idx: Number.NaN })).toBe(false);
  });
});

describe('resolveBack', () => {
  const motor = backTo('Motor', '/productos?cat=motor');

  it('con historial del sitio vuelve a la página anterior: «Volver», con nombre accesible propio', () => {
    expect(resolveBack(true, motor)).toEqual({
      kind: 'history',
      to: '/productos?cat=motor',
      text: 'Volver',
      ariaLabel: 'Volver a la página anterior',
    });
  });

  it('sin historial va al destino de respaldo y lo dice en pantalla («Volver a Motor»)', () => {
    expect(resolveBack(false, motor)).toEqual({
      kind: 'fallback',
      to: '/productos?cat=motor',
      text: 'Volver a Motor',
      ariaLabel: undefined,
    });
  });

  it('el nombre accesible empieza con el texto visible (WCAG 2.5.3)', () => {
    const history = resolveBack(true, motor);
    expect(history.ariaLabel?.startsWith(history.text)).toBe(true);
  });
});

describe('destinos', () => {
  it('backTo arma el texto con el nombre del destino', () => {
    expect(backTo('Bujías', '/productos?cat=bujias')).toEqual({
      to: '/productos?cat=bujias',
      label: 'Volver a Bujías',
    });
  });

  it('el inicio dice «Volver al inicio»', () => {
    expect(HOME_BACK).toEqual({ to: '/', label: 'Volver al inicio' });
  });

  it('los textos aprobados (v2.17)', () => {
    expect(BACK_TEXTS).toEqual({ back: 'Volver', previousPage: 'Volver a la página anterior' });
  });
});
