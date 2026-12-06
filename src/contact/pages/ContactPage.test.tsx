import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Footer } from '@/shared/layout';
import { renderWithProviders } from '@/test/render';
import { ContactPage } from './ContactPage';

/*
 * Con los datos reales del negocio (src/shared/config/business.ts, 5-dic-2026), no con los de
 * prueba: Contacto y el pie muestran dirección, horario y los dos teléfonos, y nunca un correo.
 */
const ADDRESS =
  'Centro Comercial Arelys, contiguo al Centro de Sonido, San Isidro de El General, Pérez Zeledón, San José, Costa Rica.';

function renderPage() {
  return renderWithProviders(
    <>
      <ContactPage />
      <Footer />
    </>,
  );
}

const timeOf = (scope: HTMLElement, days: string) =>
  within(scope).getByText(days).nextElementSibling?.textContent;

describe('Contacto y pie con los datos del negocio', () => {
  it('muestran la dirección y su referencia', () => {
    renderPage();
    const main = screen.getByRole('region', { name: 'Visítanos o escríbenos' });
    expect(within(main).getAllByText(ADDRESS).length).toBeGreaterThan(0);
    expect(
      within(main).getByText('Cerca del Complejo Cultural de Pérez Zeledón.'),
    ).toBeInTheDocument();
    expect(within(screen.getByRole('contentinfo')).getByText(ADDRESS)).toBeInTheDocument();
  });

  it('muestran el horario completo, con el domingo cerrado', () => {
    renderPage();
    const scopes = [
      screen.getByText('Horario', { selector: 'span' }).closest('li')!,
      screen.getByRole('contentinfo'),
    ];
    for (const scope of scopes) {
      expect(timeOf(scope, 'Lunes a viernes')).toBe('7:30 a. m. – 6:00 p. m.');
      expect(timeOf(scope, 'Sábado')).toBe('8:00 a. m. – 4:00 p. m.');
      expect(timeOf(scope, 'Domingo')).toBe('Cerrado');
    }
  });

  it('muestran los dos teléfonos: WhatsApp al principal y llamada al segundo', () => {
    renderPage();
    const footer = screen.getByRole('contentinfo');
    const whatsapp = screen.getAllByRole('link', { name: /8565-5646/ });
    expect(whatsapp.length).toBeGreaterThanOrEqual(2);
    for (const link of whatsapp) {
      expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\//);
    }
    expect(screen.getByRole('link', { name: '8557-7350' })).toHaveAttribute(
      'href',
      'tel:+50685577350',
    );
    expect(within(footer).getByRole('link', { name: 'Teléfono 8557-7350' })).toHaveAttribute(
      'href',
      'tel:+50685577350',
    );
    // WhatsApp nunca sale al segundo teléfono
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('href') ?? '').not.toMatch(/wa\.me\/\d*85577350/);
    }
  });

  it('no muestran ningún correo', () => {
    const { container } = renderPage();
    expect(screen.queryByText('Correo')).not.toBeInTheDocument();
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(container.textContent).not.toMatch(/@[\w-]+\.\w+/);
  });
});
