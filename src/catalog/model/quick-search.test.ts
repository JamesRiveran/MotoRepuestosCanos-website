import { describe, expect, it } from 'vitest';
import { quickSearchStatus, type QuickSearchState } from './quick-search';

const base: QuickSearchState = {
  term: 'bujia',
  pending: false,
  isFetching: false,
  isError: false,
  resultCount: 2,
  total: 2,
};

describe('quickSearchStatus', () => {
  it('con menos de 2 caracteres muestra sugerencias', () => {
    expect(quickSearchStatus({ ...base, term: 'b' })).toBe('idle');
    expect(quickSearchStatus({ ...base, term: '' })).toBe('idle');
  });

  it('mientras se escribe o llega la primera respuesta, carga', () => {
    expect(quickSearchStatus({ ...base, pending: true })).toBe('loading');
    expect(quickSearchStatus({ ...base, isFetching: true, resultCount: 0 })).toBe('loading');
  });

  it('mientras actualiza conserva los resultados anteriores', () => {
    expect(quickSearchStatus({ ...base, isFetching: true })).toBe('ready');
  });

  it('informa errores y búsquedas sin resultados', () => {
    expect(quickSearchStatus({ ...base, isError: true })).toBe('error');
    expect(quickSearchStatus({ ...base, resultCount: 0, total: 0 })).toBe('empty');
  });
});
