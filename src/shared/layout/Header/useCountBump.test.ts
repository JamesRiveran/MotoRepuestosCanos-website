import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCountBump } from './useCountBump';

describe('useCountBump', () => {
  it('no cuenta al montar, cuenta cada aumento y no cuenta las bajas', () => {
    const { result, rerender } = renderHook(({ count }) => useCountBump(count), {
      initialProps: { count: 3 },
    });
    expect(result.current).toBe(0);
    rerender({ count: 4 });
    expect(result.current).toBe(1);
    rerender({ count: 4 });
    expect(result.current).toBe(1);
    rerender({ count: 2 });
    expect(result.current).toBe(1);
    rerender({ count: 5 });
    expect(result.current).toBe(2);
  });
});
