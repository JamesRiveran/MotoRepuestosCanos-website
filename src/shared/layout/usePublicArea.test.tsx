import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePublicArea } from './usePublicArea';

function PublicArea() {
  usePublicArea();
  return null;
}

describe('usePublicArea (v2.22)', () => {
  it('marca <html data-area="public"> mientras está montado y la quita al salir', () => {
    expect(document.documentElement.dataset.area).toBeUndefined();
    const { unmount } = render(<PublicArea />);
    expect(document.documentElement.dataset.area).toBe('public');
    unmount();
    expect(document.documentElement.dataset.area).toBeUndefined();
  });
});
