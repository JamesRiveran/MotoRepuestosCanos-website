import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProductThumb } from './ProductThumb';

const BASE = 'https://img.test.com/products/0b7c6a1e-1111-4222-8333-944455556666';
const FULL = `${BASE}/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.webp`;
const THUMB = `${BASE}/aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee-400.webp`;

describe('ProductThumb', () => {
  it('tarjeta: miniatura de 400 px y la de 1200 para pantallas que la necesitan', () => {
    render(<ProductThumb imageUrl={FULL} alt="Casco" />);
    const image = screen.getByRole('img', { name: 'Casco' });
    expect(image).toHaveAttribute('src', THUMB);
    expect(image).toHaveAttribute('srcset', `${THUMB} 400w, ${FULL} 1200w`);
    expect(image).toHaveAttribute('sizes');
  });

  it('lupa y carrito (mini): solo la miniatura', () => {
    render(<ProductThumb imageUrl={FULL} alt="Casco" size="mini" />);
    const image = screen.getByRole('img', { name: 'Casco' });
    expect(image).toHaveAttribute('src', THUMB);
    expect(image).not.toHaveAttribute('srcset');
  });

  it('ficha (priority): la grande, la misma que anuncia la precarga', () => {
    render(<ProductThumb imageUrl={FULL} alt="Casco" priority />);
    const image = screen.getByRole('img', { name: 'Casco' });
    expect(image).toHaveAttribute('src', FULL);
    expect(image).not.toHaveAttribute('srcset');
    expect(image).toHaveAttribute('loading', 'eager');
  });

  it('vista previa local (blob:) o URL sin miniatura: se usa tal cual', () => {
    render(<ProductThumb imageUrl="blob:http://localhost/123" alt="Nueva" />);
    expect(screen.getByRole('img', { name: 'Nueva' })).toHaveAttribute(
      'src',
      'blob:http://localhost/123',
    );
  });

  it('si falta la miniatura usa la grande; si tampoco está, la imagen genérica', () => {
    render(<ProductThumb imageUrl={FULL} alt="Casco" />);
    fireEvent.error(screen.getByRole('img', { name: 'Casco' }));
    const full = screen.getByRole('img', { name: 'Casco' });
    expect(full).toHaveAttribute('src', FULL);
    expect(full).not.toHaveAttribute('srcset');
    fireEvent.error(full);
    expect(screen.getByRole('img', { name: 'Casco: foto próximamente' })).toBeInTheDocument();
  });

  it('sin foto: la imagen genérica', () => {
    render(<ProductThumb imageUrl={null} alt="Casco" />);
    expect(screen.getByText('Foto próximamente')).toBeInTheDocument();
  });
});
