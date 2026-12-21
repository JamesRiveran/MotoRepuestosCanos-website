import { describe, expect, it } from 'vitest';
import {
  noTagMatchesText,
  normalizeTagText,
  showTagSearch,
  tagOptions,
  TAG_FILTER_VISIBLE_COUNT,
} from './tag-search';

const many = Array.from({ length: 40 }, (_, i) => `marca-${i + 1}`);

describe('búsqueda en el filtro «Marca o modelo» (v2.16)', () => {
  it('compara sin tildes, sin mayúsculas y sin espacios de más', () => {
    expect(normalizeTagText('  YamaHá  ')).toBe('yamaha');
    expect(normalizeTagText('Montañera')).toBe('montanera');
    expect(normalizeTagText('dos   tiempos')).toBe('dos tiempos');
  });

  it('con el campo vacío muestra las 30 más usadas', () => {
    expect(tagOptions(many, '')).toEqual(many.slice(0, TAG_FILTER_VISIBLE_COUNT));
    expect(tagOptions(many, '   ')).toHaveLength(TAG_FILTER_VISIBLE_COUNT);
  });

  it('al escribir busca entre todas, también las que no se muestran, y conserva el orden', () => {
    expect(tagOptions(many, 'marca-4')).toEqual(['marca-4', 'marca-40']);
    expect(tagOptions(['Yamaha', 'SUZUKI', 'xr150', 'XR'], 'yamaha')).toEqual(['Yamaha']);
    expect(tagOptions(['Yamaha', 'SUZUKI', 'xr150', 'XR'], 'Xr')).toEqual(['xr150', 'XR']);
    expect(tagOptions(['montañera'], 'MONTANERA')).toEqual(['montañera']);
    expect(tagOptions(['Yamaha'], 'honda')).toEqual([]);
  });

  it('el campo aparece solo con más de 8 etiquetas', () => {
    expect(showTagSearch(many.slice(0, 8))).toBe(false);
    expect(showTagSearch(many.slice(0, 9))).toBe(true);
  });

  it('el aviso sin coincidencias dice dónde se buscó', () => {
    expect(noTagMatchesText(' hond ', true)).toBe(
      'No encontramos «hond» en esta sección. Prueba con otra palabra.',
    );
    expect(noTagMatchesText('hond', false)).toBe(
      'No encontramos «hond» en el catálogo. Prueba con otra palabra.',
    );
  });
});
