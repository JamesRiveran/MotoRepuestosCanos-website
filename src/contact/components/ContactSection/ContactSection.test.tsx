import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { photo } from '@/shared/config';
import { emptyBusiness, fullBusiness, PLACEHOLDER_TEXT } from '@/test/site-fixtures';
import { ContactSection } from './ContactSection';

const WHATSAPP = 'https://wa.me/50600000000';

describe('ContactSection', () => {
  it('con todos los datos muestra cada tarjeta y la ubicación', () => {
    render(<ContactSection info={fullBusiness} whatsappHref={WHATSAPP} />);

    expect(screen.getByRole('heading', { name: 'Visítanos o escríbenos' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '0000-0000' })).toHaveAttribute('href', WHATSAPP);
    expect(screen.getByRole('link', { name: '1111-1111' })).toHaveAttribute(
      'href',
      'tel:+50611111111',
    );
    expect(
      screen.getAllByText('Calle de prueba 123, Ciudad Prueba, Cantón Prueba, Provincia, País.'),
    ).toHaveLength(2); // tarjeta y mapa
    expect(screen.getByText('Frente al parque de prueba.')).toBeInTheDocument();
    const hours = screen.getByText('Horario').closest('li')!;
    expect(within(hours).getByText('Lunes a viernes').nextElementSibling).toHaveTextContent(
      '8:00 a. m. – 5:00 p. m.',
    );
    expect(within(hours).getByText('Domingo').nextElementSibling).toHaveTextContent('Cerrado');
    expect(screen.getByRole('link', { name: 'prueba@example.com' })).toHaveAttribute(
      'href',
      'mailto:prueba@example.com',
    );
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/prueba',
    );
    expect(screen.getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
      'href',
      'https://maps.google.com/?q=prueba',
    );
    // En el inicio no se incrusta el mapa
    expect(screen.queryByTitle(/Mapa con la ubicación/)).not.toBeInTheDocument();
  });

  it('en la página de Contacto incrusta el mapa, con nombre accesible y carga diferida', () => {
    render(<ContactSection info={fullBusiness} whatsappHref={WHATSAPP} level={1} showMap />);
    const map = screen.getByTitle('Mapa con la ubicación de Motorepuestos Canos');
    expect(map).toHaveAttribute('src', fullBusiness.mapEmbedUrl);
    expect(map).toHaveAttribute('loading', 'lazy');
    expect(screen.getByRole('link', { name: 'Cómo llegar' })).toBeInTheDocument();
  });

  it('con los datos en null muestra solo WhatsApp, sin huecos ni textos de relleno', () => {
    const { container } = render(<ContactSection info={emptyBusiness} whatsappHref={WHATSAPP} />);

    expect(screen.getByRole('heading', { name: 'Escríbenos' })).toBeInTheDocument();
    const cards = screen.getAllByRole('listitem');
    expect(cards).toHaveLength(1);
    expect(within(cards[0]!).getByRole('link', { name: '0000-0000' })).toBeInTheDocument();
    for (const label of ['Teléfono', 'Dirección', 'Horario', 'Correo', 'Redes sociales']) {
      expect(screen.queryByText(label)).not.toBeInTheDocument();
    }
    expect(screen.queryByRole('link', { name: 'Cómo llegar' })).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(PLACEHOLDER_TEXT);
  });

  describe('en el inicio, con la foto del local (AV2)', () => {
    const local = photo('/nosotros/local', 'Interior del local');

    it('datos en una columna y la foto con «Cómo llegar» encima, sin mapa ni redes', async () => {
      render(<ContactSection info={fullBusiness} whatsappHref={WHATSAPP} photo={local} />);
      expect(screen.getByRole('link', { name: '0000-0000' })).toHaveAttribute('href', WHATSAPP);
      expect(screen.getByRole('link', { name: '1111-1111' })).toBeInTheDocument();
      expect(screen.getByText('Frente al parque de prueba.')).toBeInTheDocument();
      expect(screen.getByText('Horario')).toBeInTheDocument();
      // La foto se monta después de la carga (useAfterLoad(1000))
      const image = await screen.findByRole(
        'img',
        { name: 'Interior del local' },
        { timeout: 3000 },
      );
      expect(image).toHaveAttribute('loading', 'lazy');
      const figure = image.closest('figure')!;
      expect(within(figure).getByRole('link', { name: 'Cómo llegar' })).toHaveAttribute(
        'href',
        fullBusiness.mapUrl,
      );
      expect(screen.queryByTitle(/Mapa con la ubicación/)).not.toBeInTheDocument();
      expect(screen.queryByText('Redes sociales')).not.toBeInTheDocument();
    });

    it('con los datos en null: solo WhatsApp y la foto, sin «Cómo llegar» ni relleno', () => {
      const { container } = render(
        <ContactSection info={emptyBusiness} whatsappHref={WHATSAPP} photo={local} />,
      );
      expect(screen.getAllByRole('listitem')).toHaveLength(1);
      expect(screen.queryByRole('link', { name: 'Cómo llegar' })).not.toBeInTheDocument();
      expect(container.textContent).not.toMatch(PLACEHOLDER_TEXT);
    });
  });
});
