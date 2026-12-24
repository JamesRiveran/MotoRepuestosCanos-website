import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as CatalogModule from '@/catalog';
import type * as ConfigModule from '@/shared/config';
import type { CatalogProduct, CategoryNode } from '@/catalog';
import { renderWithProviders } from '@/test/render';
import {
  emptyBusiness,
  emptyContent,
  fullBusiness,
  fullContent,
  PLACEHOLDER_TEXT,
} from '@/test/site-fixtures';
import indexHtml from '../../../index.html?raw';
import { HomePage } from './HomePage';

const site = vi.hoisted(() => ({ business: undefined as unknown, content: undefined as unknown }));

// Las fotos de las secciones esperan al fin de la carga (useAfterLoad); aquí ya llegaron
vi.mock('@/shared/layout/useAfterLoad', () => ({ useAfterLoad: () => true }));
vi.mock('@/shared/config', async (importOriginal) => {
  const actual = await importOriginal<typeof ConfigModule>();
  return {
    ...actual,
    get business() {
      return site.business;
    },
    get content() {
      return site.content;
    },
  };
});

const node = (slug: string, name: string, children: CategoryNode[] = []): CategoryNode => ({
  id: slug,
  slug,
  name,
  parentId: null,
  sortOrder: 0,
  children,
});

const tree = [node('motor', 'Motor', [node('motor--frenos', 'Frenos')]), node('cascos', 'Cascos')];
const product: CatalogProduct = {
  id: 'p1',
  sku: '10455',
  name: 'Bujía de prueba',
  price: 2385,
  taxRate: 13,
  imageUrl: null,
  size: null,
  colors: [],
  createdAt: '2026-12-01T00:00:00Z',
};

vi.mock('@/catalog', async (importOriginal) => {
  const actual = await importOriginal<typeof CatalogModule>();
  return {
    ...actual,
    useCategoryTree: () => ({ data: tree, isLoading: false, isError: false }),
    useRecentProducts: () => ({ data: [product] }),
  };
});

describe('HomePage', () => {
  beforeEach(() => {
    site.business = fullBusiness;
    site.content = fullContent;
  });

  it('el título de la pestaña es el aprobado, el mismo de index.html (fase 9)', () => {
    renderWithProviders(<HomePage renderProductActions={() => null} />);

    const approved = new DOMParser().parseFromString(indexHtml, 'text/html').title;
    expect(approved).toBe('Motorepuestos Canos · Repuestos y accesorios para tu moto');
    // React reemplaza el título de index.html al cargar la página: deben coincidir
    expect(document.title).toBe(approved);
  });

  it('con el contenido completo muestra todas las secciones del inicio', async () => {
    renderWithProviders(<HomePage renderProductActions={() => <button>Agregar</button>} />);

    expect(screen.getByRole('region', { name: 'Mensajes principales' })).toBeInTheDocument();
    expect(screen.getByText('Beneficio uno')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cascos' })).toHaveAttribute(
      'href',
      '/productos?cat=cascos',
    );
    expect(screen.getByText('1 categoría')).toBeInTheDocument();
    // Foto propia de la sección (v2.22, D2): decorativa, solo en la que la tiene
    const cascosPhoto = screen.getByRole('link', { name: 'Cascos' }).querySelector('img');
    expect(cascosPhoto).toHaveAttribute('src', '/inicio/secciones/cascos-800.webp');
    expect(cascosPhoto).toHaveAttribute('alt', '');
    expect(screen.getByRole('link', { name: /^Motor/ }).querySelector('img')).toBeNull();
    expect(await screen.findByRole('link', { name: 'Bujía de prueba' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Cotiza en tres pasos/ })).toBeInTheDocument();
    expect(screen.getByText('Marca A')).toBeInTheDocument();
    expect(screen.getByText('Resumen del negocio.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Visítanos o escríbenos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cómo llegar' })).toBeInTheDocument();
    // AV1 (v2.25): sin antetítulos en mayúsculas sobre los títulos de sección
    for (const eyebrow of ['Catálogo', 'Novedades', 'Cómo funciona', 'Contacto', 'Nosotros']) {
      expect(screen.queryByText(eyebrow, { exact: true })).toBeNull();
    }
  });

  it('con los datos del negocio en null omite marcas, Quiénes somos y datos de contacto', () => {
    site.business = emptyBusiness;
    site.content = emptyContent;
    const { container } = renderWithProviders(<HomePage />);

    // Lo que no depende del negocio sigue igual
    expect(screen.getByRole('region', { name: 'Mensajes principales' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Explora por sección' })).toBeInTheDocument();
    // Lo pendiente no aparece
    expect(screen.getByRole('link', { name: 'Cascos' }).querySelector('img')).toBeNull();
    expect(
      screen.queryByRole('heading', { name: 'Marcas que encontrarás' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Quiénes somos' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Escríbenos' })).toBeInTheDocument();
    expect(screen.queryByText('Dirección')).not.toBeInTheDocument();
    expect(screen.queryByText('Horario')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Cómo llegar' })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(PLACEHOLDER_TEXT);
  });
});
