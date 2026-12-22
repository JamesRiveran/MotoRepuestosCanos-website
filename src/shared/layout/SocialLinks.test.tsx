import { act, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SocialLinks } from './SocialLinks';

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

afterEach(() => {
  setVisibility('visible');
});

describe('SocialLinks con destello (v2.18)', () => {
  it('cada red lleva el ícono plateado y dos copias de sus líneas: el ciclo y el mouse/foco', () => {
    render(<SocialLinks variant="compact" highlight />);
    const list = screen.getByRole('list', { name: 'Redes sociales' });

    for (const name of ['Facebook', 'Instagram', 'TikTok']) {
      const link = within(list).getByRole('link', { name });
      expect(within(link).getByTestId('social-shine-loop')).toBeInTheDocument();
      expect(within(link).getByTestId('social-shine-hover')).toBeInTheDocument();
      // El ícono base pinta con el degradado metálico
      const gradient = link.querySelector('linearGradient');
      expect(gradient).not.toBeNull();
      expect(
        link.querySelector(`[stroke="url(#${gradient?.id})"], [fill="url(#${gradient?.id})"]`),
      ).not.toBeNull();
      // Todas las formas miden 100 para que el tramo de luz sea igual en las tres redes
      for (const shape of link.querySelectorAll('path, rect, line')) {
        expect(shape).toHaveAttribute('pathLength', '100');
      }
    }
  });

  it('en TikTok (figura rellena) el destello del ciclo va recortado a la figura', () => {
    render(<SocialLinks variant="compact" highlight />);
    const tiktok = screen.getByRole('link', { name: 'TikTok' });
    const clip = tiktok.querySelector('clipPath');
    expect(clip).not.toBeNull();
    expect(within(tiktok).getByTestId('social-shine-loop').querySelector('g')).toHaveAttribute(
      'clip-path',
      `url(#${clip?.id})`,
    );
    expect(screen.getByRole('link', { name: 'Facebook' }).querySelector('clipPath')).toBeNull();
  });

  it('sin highlight (pie) el ícono va en currentColor, sin destello ni degradado', () => {
    render(<SocialLinks />);
    const list = screen.getByRole('list', { name: 'Redes sociales' });
    expect(within(list).queryAllByTestId(/social-shine/)).toHaveLength(0);
    expect(list.querySelector('linearGradient')).toBeNull();
    expect(list.querySelector('[stroke="currentColor"]')).not.toBeNull();
    expect(list).not.toHaveClass('highlight');
  });

  it('se pausa mientras la pestaña no se ve y sigue al volver', () => {
    render(<SocialLinks variant="compact" highlight />);
    const list = screen.getByRole('list', { name: 'Redes sociales' });
    expect(list).toHaveClass('highlight');
    expect(list).not.toHaveClass('paused');

    setVisibility('hidden');
    expect(list).toHaveClass('paused');

    setVisibility('visible');
    expect(list).not.toHaveClass('paused');
  });

  it('los enlaces conservan su nombre y abren en otra pestaña', () => {
    render(<SocialLinks highlight />);
    for (const name of ['Facebook', 'Instagram', 'TikTok']) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });
});
