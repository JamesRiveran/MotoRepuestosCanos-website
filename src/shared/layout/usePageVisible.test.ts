import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { usePageVisible } from './usePageVisible';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

afterEach(() => {
  setVisibility('visible');
});

describe('usePageVisible', () => {
  it('sigue la visibilidad de la pestaña', () => {
    const { result } = renderHook(() => usePageVisible());
    expect(result.current).toBe(true);

    setVisibility('hidden');
    expect(result.current).toBe(false);

    setVisibility('visible');
    expect(result.current).toBe(true);
  });

  it('deja de escuchar al desmontarse', () => {
    const { result, unmount } = renderHook(() => usePageVisible());
    unmount();
    setVisibility('hidden');
    expect(result.current).toBe(true);
  });
});
