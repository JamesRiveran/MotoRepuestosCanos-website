import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fullContent } from '@/test/site-fixtures';
import { HeroCarousel } from './HeroCarousel';

const slides = fullContent.heroSlides;

function renderCarousel(list = slides) {
  return render(
    <MemoryRouter>
      <HeroCarousel slides={list} whatsappHref="https://wa.me/50600000000" />
    </MemoryRouter>,
  );
}

const visibleTitle = () => screen.getByRole('heading', { level: 2 }).textContent;

describe('HeroCarousel', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra la primera diapositiva completa: antetítulo, texto, foto y acciones', () => {
    renderCarousel();
    expect(visibleTitle()).toBe('Mensaje uno');
    expect(screen.getByText('Antetítulo uno')).toBeInTheDocument();
    expect(screen.getByText('Texto uno')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Foto uno' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Acción uno' })).toHaveAttribute('href', '/productos');
    expect(screen.getByRole('group', { name: '1 de 2' })).toBeInTheDocument();
  });

  it('una diapositiva sin datos opcionales muestra solo el título y WhatsApp', async () => {
    renderCarousel();
    await userEvent.click(screen.getByRole('button', { name: 'Mensaje siguiente' }));
    expect(visibleTitle()).toBe('Mensaje dos');
    const group = screen.getByRole('group', { name: '2 de 2' });
    expect(group.querySelector('img')).toBeNull();
    expect(group.querySelectorAll('a')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Escríbenos por WhatsApp' })).toBeInTheDocument();
  });

  it('se maneja con botones, puntos y flechas del teclado', async () => {
    renderCarousel();
    await userEvent.click(screen.getByRole('button', { name: 'Mensaje anterior' }));
    expect(visibleTitle()).toBe('Mensaje dos');
    await userEvent.click(screen.getByRole('button', { name: 'Ir al mensaje 1' }));
    expect(visibleTitle()).toBe('Mensaje uno');
    fireEvent.keyDown(screen.getByRole('region', { name: 'Mensajes principales' }), {
      key: 'ArrowRight',
    });
    expect(visibleTitle()).toBe('Mensaje dos');
  });

  it('avanza solo y se puede pausar', () => {
    vi.useFakeTimers();
    renderCarousel();
    act(() => vi.advanceTimersByTime(7000));
    expect(visibleTitle()).toBe('Mensaje dos');

    fireEvent.click(screen.getByRole('button', { name: 'Pausar carrusel' }));
    // El clic dejó el foco dentro: se suelta para comprobar que la pausa basta
    fireEvent.blur(screen.getByRole('button', { name: 'Reanudar carrusel' }));
    act(() => vi.advanceTimersByTime(21000));
    expect(visibleTitle()).toBe('Mensaje dos');
  });

  it('con una sola diapositiva no muestra controles', () => {
    renderCarousel([slides[0]!]);
    expect(screen.queryByRole('button', { name: 'Mensaje siguiente' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pausar carrusel' })).not.toBeInTheDocument();
  });

  it('respeta la preferencia de reducir el movimiento', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }));
    vi.useFakeTimers();
    renderCarousel();
    expect(screen.getByRole('button', { name: 'Reanudar carrusel' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(21000));
    expect(visibleTitle()).toBe('Mensaje uno');
  });
});
