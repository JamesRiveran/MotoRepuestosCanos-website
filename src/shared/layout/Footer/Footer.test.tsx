import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as ConfigModule from '@/shared/config';
import { emptyBusiness, fullBusiness, PLACEHOLDER_TEXT } from '@/test/site-fixtures';
import { TopBar } from '../Header/TopBar';
import { Footer } from './Footer';

// El plateado de las redes llega 4 s después de la carga; aquí se ve desde el principio
vi.mock('../useAfterLoad', () => ({ useAfterLoad: () => true }));

const site = vi.hoisted(() => ({ business: undefined as unknown }));

vi.mock('@/shared/config', async (importOriginal) => {
  const actual = await importOriginal<typeof ConfigModule>();
  return {
    ...actual,
    get business() {
      return site.business;
    },
  };
});

function renderLayout() {
  return render(
    <MemoryRouter>
      <TopBar />
      <Footer
        sections={
          <ul>
            <li>Motor</li>
          </ul>
        }
      />
    </MemoryRouter>,
  );
}

describe('barra superior y pie de página', () => {
  beforeEach(() => {
    site.business = fullBusiness;
  });

  it('sin secciones (cargando o con error) no muestra el título «Secciones» ni su lista', () => {
    render(
      <MemoryRouter>
        <Footer sections={null} sectionsReady={false} />
        <Footer sections={<span>nada</span>} sectionsReady={false} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('heading', { name: 'Secciones' })).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Secciones del catálogo' })).toBeNull();
    expect(screen.queryByText('nada')).not.toBeInTheDocument();
  });

  it('con las secciones listas muestra su título y su lista', () => {
    renderLayout();
    expect(screen.getByRole('heading', { name: 'Secciones' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Secciones del catálogo' })).toHaveTextContent(
      'Motor',
    );
  });

  it('con todos los datos muestran contacto, horario, ubicación y redes', () => {
    renderLayout();
    const footer = screen.getByRole('contentinfo');

    expect(screen.getByText('Ciudad Prueba, Cantón Prueba')).toBeInTheDocument(); // barra superior
    expect(
      within(footer).getByText(
        'Calle de prueba 123, Ciudad Prueba, Cantón Prueba, Provincia, País.',
      ),
    ).toBeInTheDocument();
    // Barra superior: solo los días abiertos
    expect(
      screen.getByText('Lunes a viernes 8:00 a. m. – 5:00 p. m. · Sábado 8:00 a. m. – 12:00 m. d.'),
    ).toBeInTheDocument();
    // Pie: horario completo como lista de definiciones, con el domingo cerrado
    expect(within(footer).getByRole('heading', { name: 'Horario' })).toBeInTheDocument();
    expect(within(footer).getByText('Domingo').nextElementSibling).toHaveTextContent('Cerrado');
    expect(within(footer).getByRole('link', { name: 'Teléfono 1111-1111' })).toHaveAttribute(
      'href',
      'tel:+50611111111',
    );
    expect(within(footer).getByRole('link', { name: 'Ver en Google Maps' })).toBeInTheDocument();
    expect(within(footer).getByRole('link', { name: 'prueba@example.com' })).toBeInTheDocument();
    expect(within(footer).getByRole('link', { name: 'TikTok' })).toHaveAttribute(
      'href',
      'https://www.tiktok.com/@prueba',
    );
    expect(screen.getAllByRole('list', { name: 'Redes sociales' })).toHaveLength(2);
    expect(
      within(footer).getByRole('navigation', { name: 'Secciones del catálogo' }),
    ).toBeInTheDocument();
  });

  it('la nota legal dice «Precios finales en colones» y no menciona a los exentos (v2.21)', () => {
    site.business = fullBusiness;
    renderLayout();
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(
      'Precios finales en colones. La disponibilidad se confirma por WhatsApp.',
    );
    expect(footer).not.toHaveTextContent(/exento/i);
  });

  it('el destello plateado va en la franja superior y no en el pie (v2.18)', () => {
    site.business = fullBusiness;
    renderLayout();
    const footer = screen.getByRole('contentinfo');
    const lists = screen.getAllByRole('list', { name: 'Redes sociales' });
    const topBarSocial = lists.find((list) => !footer.contains(list))!;
    const footerSocial = within(footer).getByRole('list', { name: 'Redes sociales' });
    expect(within(topBarSocial).getAllByTestId('social-shine-loop')).toHaveLength(3);
    expect(within(footerSocial).queryAllByTestId(/social-shine/)).toHaveLength(0);
  });

  it('con los datos en null muestran solo WhatsApp, sin redes ni relleno', () => {
    site.business = emptyBusiness;
    const { container } = renderLayout();

    expect(screen.getAllByRole('link', { name: /WhatsApp 0000-0000/ })).toHaveLength(2);
    expect(screen.queryByRole('list', { name: 'Redes sociales' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Teléfono/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ver en Google Maps' })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(PLACEHOLDER_TEXT);
  });
});
