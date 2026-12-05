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
        tagline="Taller y motorepuestos"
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

  it('con el contenido en null muestra solo lo que ya existe, sin relleno', () => {
    const { container } = renderDetails(emptyContent.about);
    expect(screen.getByText('Taller y motorepuestos')).toBeInTheDocument();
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
