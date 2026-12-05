import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { emptyContent, fullContent } from '@/test/site-fixtures';
import { AboutSummary } from './AboutSummary';

describe('AboutSummary', () => {
  it('con el contenido completo muestra resumen, años, foto y enlace', () => {
    render(
      <MemoryRouter>
        <AboutSummary about={fullContent.about} href="/nosotros" />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Quiénes somos' })).toBeInTheDocument();
    expect(screen.getByText('Resumen del negocio.')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('años de experiencia')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Fachada del local' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Conoce más sobre nosotros' })).toHaveAttribute(
      'href',
      '/nosotros',
    );
  });

  it('sin resumen del negocio no se muestra', () => {
    const { container } = render(
      <MemoryRouter>
        <AboutSummary about={emptyContent.about} href="/nosotros" />
      </MemoryRouter>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('sin años ni foto muestra el resumen con el logotipo', () => {
    render(
      <MemoryRouter>
        <AboutSummary
          about={{ ...emptyContent.about, summary: 'Solo el resumen.' }}
          href="/nosotros"
        />
      </MemoryRouter>,
    );
    expect(screen.getByText('Solo el resumen.')).toBeInTheDocument();
    expect(screen.queryByText('años de experiencia')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /.+/ })).not.toBeInTheDocument();
  });
});
