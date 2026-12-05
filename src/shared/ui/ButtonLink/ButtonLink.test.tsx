import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ButtonLink } from './ButtonLink';

describe('ButtonLink', () => {
  it('usa el router para las rutas internas', () => {
    render(
      <MemoryRouter>
        <ButtonLink to="/productos">Ver productos</ButtonLink>
      </MemoryRouter>,
    );
    const link = screen.getByRole('link', { name: 'Ver productos' });
    expect(link).toHaveAttribute('href', '/productos');
    expect(link).not.toHaveAttribute('target');
  });

  it('abre las URL web externas en otra pestaña', () => {
    render(<ButtonLink to="https://maps.google.com/?q=1">Abrir mapa</ButtonLink>);
    const link = screen.getByRole('link', { name: 'Abrir mapa' });
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('los enlaces tel: abren en la misma pestaña', () => {
    render(<ButtonLink to="tel:+50685577350">Llamar</ButtonLink>);
    expect(screen.getByRole('link', { name: 'Llamar' })).not.toHaveAttribute('target');
  });
});
