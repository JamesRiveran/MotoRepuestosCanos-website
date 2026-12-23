import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { photo } from '@/shared/config';
import { renderWithProviders } from '@/test/render';
import type { HomeSection } from '../../hooks';
import { SectionGrid } from './SectionGrid';

// Las fotos esperan al fin de la carga (useAfterLoad); aquí se decide a mano
const afterLoad = vi.hoisted(() => ({ ready: false }));
vi.mock('@/shared/layout/useAfterLoad', () => ({ useAfterLoad: () => afterLoad.ready }));

const sections: HomeSection[] = [
  {
    id: 'm',
    name: 'Motor',
    href: '/productos?cat=motor',
    childCount: 2,
    featured: false,
    photo: photo('/inicio/secciones/motor', 'Pistón', [7, 3]),
  },
  {
    id: 'o',
    name: 'Otros repuestos',
    href: '/productos?cat=otros-repuestos',
    childCount: 0,
    featured: false,
    photo: null,
  },
];

const renderGrid = () =>
  renderWithProviders(
    <SectionGrid sections={sections} isLoading={false} catalogHref="/productos" />,
  );

describe('SectionGrid', () => {
  beforeEach(() => {
    afterLoad.ready = false;
  });

  it('no pide las fotos antes de que termine la carga', () => {
    renderGrid();
    expect(screen.getByRole('link', { name: /^Motor/ }).querySelector('img')).toBeNull();
  });

  it('después de la carga monta la foto 7:3, decorativa y en diferido; sin foto, el trazo rojo', () => {
    afterLoad.ready = true;
    renderGrid();
    const img = screen.getByRole('link', { name: /^Motor/ }).querySelector('img');
    expect(img).toHaveAttribute('src', '/inicio/secciones/motor-800.webp');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('width', '1600');
    expect(img).toHaveAttribute('height', '686');
    const other = screen.getByRole('link', { name: 'Otros repuestos' });
    expect(other.querySelector('img')).toBeNull();
    expect(other.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });
});
