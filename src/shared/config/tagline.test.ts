import { describe, expect, it } from 'vitest';
import { business } from './business';
import { content } from './content';

/** Lema del negocio aprobado el 15-dic (el mismo texto del título del inicio en index.html). */
describe('lema del negocio', () => {
  it('es «Repuestos y accesorios para tu moto»', () => {
    expect(business.tagline).toBe('Repuestos y accesorios para tu moto');
  });

  it('la línea sobre el primer mensaje del carrusel usa el mismo lema', () => {
    expect(content.heroSlides[0]?.eyebrow).toBe(business.tagline);
  });
});
