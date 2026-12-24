import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { photo } from '@/shared/config';
import type * as SharedLayout from '@/shared/layout';
import { fullContent } from '@/test/site-fixtures';
import { HeroCarousel } from './HeroCarousel';

const load = vi.hoisted(() => ({ done: false }));
vi.mock('@/shared/layout', async (importOriginal) => ({
  ...(await importOriginal<typeof SharedLayout>()),
  useAfterLoad: () => load.done,
}));

const slides = fullContent.heroSlides;

function renderCarousel(list = slides) {
  return render(
    <MemoryRouter>
      <HeroCarousel slides={list} whatsappHref="https://wa.me/50600000000" />
    </MemoryRouter>,
  );
}

// Todos los slides están en el riel (scroll-snap); el que se ve es el único sin inert
const currentSlide = () => document.querySelector<HTMLElement>('[role="group"]:not([inert])')!;
const visibleTitle = () => currentSlide().querySelector('h2')?.textContent;

describe('HeroCarousel', () => {
  afterEach(() => {
    vi.useRealTimers();
    load.done = false;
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

  it('la foto del primer slide es el LCP: con prioridad alta, srcset y tamaños reservados', () => {
    renderCarousel();
    const image = screen.getByRole('img', { name: 'Foto uno' });
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image).not.toHaveAttribute('loading', 'lazy');
    // Pantallas angostas: la versión centrada (AV3); anchas: la del mosaico, por <source>
    expect(image.getAttribute('srcset')).toContain('/contenido/inicio/uno-angosta-800.webp 800w');
    expect(image).toHaveAttribute('sizes', '100vw');
    expect(image).toHaveAttribute('width', '1600');
    expect(image).toHaveAttribute('height', '1067');
    const source = image.parentElement!.querySelector('source')!;
    expect(source).toHaveAttribute('media', '(min-width: 1024px)');
    expect(source.getAttribute('srcset')).toContain('/contenido/inicio/uno-800.webp 800w');
    expect(source).toHaveAttribute('sizes', '62vw');
  });

  it('sin versión angosta usa la misma foto en todas las pantallas', () => {
    renderCarousel([{ ...slides[0]!, narrowImage: null }]);
    const image = screen.getByRole('img', { name: 'Foto uno' });
    expect(image.getAttribute('srcset')).toContain('/contenido/inicio/uno-800.webp 800w');
    expect(image).toHaveAttribute('sizes', '(min-width: 1024px) 62vw, 100vw');
    expect(image.parentElement!.querySelector('source')).toBeNull();
  });

  it('las fotos de los otros slides se piden recién después de la carga', () => {
    const list = [slides[0]!, { ...slides[1]!, image: photo('/contenido/inicio/dos', 'Foto dos') }];
    const view = renderCarousel(list);
    expect(document.querySelector('img[alt="Foto dos"]')).toBeNull();
    load.done = true;
    view.rerender(
      <MemoryRouter>
        <HeroCarousel slides={list} whatsappHref="https://wa.me/50600000000" />
      </MemoryRouter>,
    );
    expect(document.querySelector('img[alt="Foto dos"]')).not.toBeNull();
  });

  it('los slides que no se ven quedan inertes (no se enfocan ni se leen)', () => {
    renderCarousel();
    expect(screen.getByRole('group', { name: '1 de 2' })).not.toHaveAttribute('inert');
    expect(document.querySelector('[aria-label="2 de 2"]')).toHaveAttribute('inert');
  });

  it('una diapositiva sin datos opcionales muestra solo el título y WhatsApp', async () => {
    renderCarousel();
    await userEvent.click(screen.getByRole('button', { name: 'Mensaje siguiente' }));
    expect(visibleTitle()).toBe('Mensaje dos');
    const group = currentSlide();
    expect(group).toHaveAccessibleName('2 de 2');
    expect(group.querySelector('img')).toBeNull();
    expect(group.querySelectorAll('a')).toHaveLength(1);
    expect(group).toHaveTextContent('Escríbenos por WhatsApp');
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
