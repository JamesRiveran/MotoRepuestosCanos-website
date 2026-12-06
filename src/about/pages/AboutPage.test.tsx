import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { AboutPage } from './AboutPage';

describe('Quiénes somos con el texto del negocio', () => {
  it('muestra los dos párrafos tal cual, en tuteo', () => {
    renderWithProviders(<AboutPage />);
    expect(
      screen.getByText(
        'En Motorepuestos Canos encontrarás cascos, llantas, repuestos y accesorios para tu motocicleta. Trabajamos con marcas reconocidas para ofrecerte productos que se ajusten a tus necesidades.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('¡Todo lo que buscas para tu moto, en un solo lugar!'),
    ).toBeInTheDocument();
  });
});
