import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { emptyContent, fullContent, PLACEHOLDER_TEXT } from '@/test/site-fixtures';
import { AboutDetails } from './AboutDetails';

function renderDetails(about = fullContent.about) {
  return render(
    <MemoryRouter>
      <AboutDetails
        about={about}
        tagline="Repuestos y accesorios para tu moto"
        catalogHref="/productos"
        whatsappHref="https://wa.me/50600000000"
      />
    </MemoryRouter>,
  );
}

describe('AboutDetails', () => {
  it('con el contenido completo muestra el texto, los años y la foto', () => {
    renderDetails();
    expect(screen.getByText('Párrafo uno.')).toBeInTheDocument();
    expect(screen.getByText('Párrafo dos.')).toBeInTheDocument();
    expect(screen.getByText('años de experiencia')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Fachada del local' })).toBeInTheDocument();
  });

  it('la primera foto carga de inmediato y las demás en diferido, con varios tamaños', () => {
    renderDetails();
    const main = screen.getByRole('img', { name: 'Fachada del local' });
    expect(main).toHaveAttribute('loading', 'eager');
    expect(main).toHaveAttribute('fetchpriority', 'high');
    expect(main.getAttribute('srcset')).toBe(
      '/nosotros/local-480.webp 480w, /nosotros/local-800.webp 800w, /nosotros/local-1200.webp 1200w, /nosotros/local-1600.webp 1600w',
    );
    expect(main).toHaveAttribute('sizes');
    expect(main).toHaveAttribute('width', '1600');
    expect(main).toHaveAttribute('height', '1200');
    const gallery = screen.getByRole('region', { name: 'Fotos del local' });
    const more = screen.getByRole('img', { name: 'Exhibidor de cascos' });
    expect(gallery).toContainElement(more);
    expect(more).toHaveAttribute('loading', 'lazy');
  });

  it('con el contenido en null muestra solo lo que ya existe, sin relleno', () => {
    const { container } = renderDetails(emptyContent.about);
    expect(screen.getByText('Repuestos y accesorios para tu moto')).toBeInTheDocument();
    expect(screen.queryByText('años de experiencia')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /.+/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver productos' })).toHaveAttribute(
      'href',
      '/productos',
    );
    expect(screen.getByRole('link', { name: 'Escríbenos por WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/50600000000',
    );
    expect(container.textContent).not.toMatch(PLACEHOLDER_TEXT);
  });
});
