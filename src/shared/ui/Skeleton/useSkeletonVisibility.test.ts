import { IsRestoringProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSkeletonVisibility } from './useSkeletonVisibility';

describe('useSkeletonVisibility', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('con los datos ya en la caché, nunca hay skeleton', () => {
    const { result } = renderHook(() => useSkeletonVisibility(false));
    expect(result.current).toBeNull();
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current).toBeNull();
  });

  it('una carga de menos de 200 ms no lo muestra (solo reserva el espacio)', () => {
    const { result, rerender } = renderHook(({ loading }) => useSkeletonVisibility(loading), {
      initialProps: { loading: true },
    });
    expect(result.current).toBe('waiting');
    act(() => void vi.advanceTimersByTime(150));
    rerender({ loading: false });
    expect(result.current).toBeNull();
    act(() => void vi.advanceTimersByTime(500));
    expect(result.current).toBeNull();
  });

  it('pasados 200 ms se ve, y dura al menos 400 ms aunque los datos lleguen antes', () => {
    const { result, rerender } = renderHook(({ loading }) => useSkeletonVisibility(loading), {
      initialProps: { loading: true },
    });
    act(() => void vi.advanceTimersByTime(200));
    expect(result.current).toBe('visible');
    act(() => void vi.advanceTimersByTime(100));
    rerender({ loading: false });
    expect(result.current).toBe('visible');
    act(() => void vi.advanceTimersByTime(299));
    expect(result.current).toBe('visible');
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current).toBeNull();
  });

  it('si la carga dura más de 400 ms, el contenido entra apenas llega', () => {
    const { result, rerender } = renderHook(({ loading }) => useSkeletonVisibility(loading), {
      initialProps: { loading: true },
    });
    act(() => void vi.advanceTimersByTime(1200));
    rerender({ loading: false });
    act(() => void vi.advanceTimersByTime(0));
    expect(result.current).toBeNull();
  });

  it('una carga nueva vuelve a esperar 200 ms', () => {
    const { result, rerender } = renderHook(({ loading }) => useSkeletonVisibility(loading), {
      initialProps: { loading: false },
    });
    rerender({ loading: true });
    expect(result.current).toBe('waiting');
    act(() => void vi.advanceTimersByTime(200));
    expect(result.current).toBe('visible');
  });

  it('mientras se recupera la caché guardada, espera sin verse', () => {
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(IsRestoringProvider, { value: true }, children);
    const { result } = renderHook(() => useSkeletonVisibility(true), { wrapper });
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current).toBe('waiting');
  });
});
