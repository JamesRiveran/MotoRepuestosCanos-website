import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BackBarCrumbs } from './back-crumbs';
import { BackCrumbsSlotContext } from './back-crumbs-context';

const Crumbs = () => (
  <BackBarCrumbs>
    <nav aria-label="Migas de pan">Productos</nav>
  </BackBarCrumbs>
);

describe('BackBarCrumbs (AV1, v2.25)', () => {
  it('pone las migas en el hueco de la franja «Volver»', () => {
    const slot = document.createElement('div');
    slot.setAttribute('data-testid', 'hueco');
    document.body.appendChild(slot);
    render(
      <BackCrumbsSlotContext.Provider value={slot}>
        <main data-testid="pagina">
          <Crumbs />
        </main>
      </BackCrumbsSlotContext.Provider>,
    );
    expect(within(slot).getByRole('navigation', { name: 'Migas de pan' })).toBeInTheDocument();
    expect(within(screen.getByTestId('pagina')).queryByRole('navigation')).toBeNull();
    slot.remove();
  });

  it('sin franja, las dibuja en su lugar', () => {
    render(
      <main data-testid="pagina">
        <Crumbs />
      </main>,
    );
    expect(
      within(screen.getByTestId('pagina')).getByRole('navigation', { name: 'Migas de pan' }),
    ).toBeInTheDocument();
  });
});
