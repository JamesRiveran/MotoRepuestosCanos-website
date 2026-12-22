import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAfterLoad } from './useAfterLoad';

function setReadyState(state: DocumentReadyState) {
  Object.defineProperty(document, 'readyState', { configurable: true, get: () => state });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  setReadyState('complete');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('useAfterLoad', () => {
  it('con la página ya cargada, se activa al pasar el margen', () => {
    setReadyState('complete');
    const { result } = renderHook(() => useAfterLoad(4000));
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it('si la página aún carga, el margen cuenta desde el evento load', () => {
    setReadyState('loading');
    const { result } = renderHook(() => useAfterLoad(4000));
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(result.current).toBe(false);

    act(() => {
      window.dispatchEvent(new Event('load'));
      vi.advanceTimersByTime(4000);
    });
    expect(result.current).toBe(true);
  });

  it('espera a que el navegador quede libre si ofrece requestIdleCallback', () => {
    setReadyState('complete');
    let idle: (() => void) | undefined;
    vi.stubGlobal('requestIdleCallback', (callback: () => void) => {
      idle = callback;
      return 1;
    });
    vi.stubGlobal('cancelIdleCallback', vi.fn());
    const { result } = renderHook(() => useAfterLoad(4000));
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(result.current).toBe(false);
    act(() => idle?.());
    expect(result.current).toBe(true);
  });

  it('cuenta desde el fin de la carga: lo que se monta después espera solo lo que falta', () => {
    setReadyState('complete');
    vi.spyOn(performance, 'now').mockReturnValue(10_000);
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { loadEventEnd: 7000 } as unknown as PerformanceEntry,
    ]);
    const { result } = renderHook(() => useAfterLoad(4000));
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(result.current).toBe(false);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(true);
  });

  it('montado mucho después de la carga, se activa enseguida', () => {
    setReadyState('complete');
    vi.spyOn(performance, 'now').mockReturnValue(70_000);
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([
      { loadEventEnd: 10_000 } as unknown as PerformanceEntry,
    ]);
    const { result } = renderHook(() => useAfterLoad(4000));
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(result.current).toBe(true);
  });

  it('al desmontarse cancela lo pendiente', () => {
    setReadyState('complete');
    const { result, unmount } = renderHook(() => useAfterLoad(4000));
    unmount();
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(result.current).toBe(false);
  });
});
