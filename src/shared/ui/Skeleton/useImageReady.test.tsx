import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useImageReady } from './useImageReady';

function Photo({ src }: { src: string }) {
  const { state, imageProps } = useImageReady(src);
  return <img src={src} alt="Foto" data-state={state} {...imageProps} />;
}

describe('useImageReady', () => {
  it('empieza cargando y queda cargada al terminar', () => {
    render(<Photo src="/a.webp" />);
    const img = screen.getByRole('img', { name: 'Foto' });
    expect(img).toHaveAttribute('data-state', 'loading');
    fireEvent.load(img);
    expect(img).toHaveAttribute('data-state', 'loaded');
  });

  it('si falla, lo dice', () => {
    render(<Photo src="/a.webp" />);
    const img = screen.getByRole('img', { name: 'Foto' });
    fireEvent.error(img);
    expect(img).toHaveAttribute('data-state', 'failed');
  });

  it('una foto nueva vuelve a cargar', () => {
    const { rerender } = render(<Photo src="/a.webp" />);
    fireEvent.load(screen.getByRole('img', { name: 'Foto' }));
    rerender(<Photo src="/b.webp" />);
    expect(screen.getByRole('img', { name: 'Foto' })).toHaveAttribute('data-state', 'loading');
  });
});
