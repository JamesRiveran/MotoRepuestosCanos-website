import type { CDPSession, Page } from '@playwright/test';

/*
 * Toques reales con el protocolo de Chromium (Input.dispatchTouchEvent): el navegador genera los
 * eventos de puntero y respeta touch-action como en un teléfono. Solo en Chromium (proyecto Pixel 7);
 * Playwright no puede simular toques reales en WebKit.
 */
type Point = { x: number; y: number };

async function touch(
  cdp: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  points: Point[],
) {
  await cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: points.map((p, id) => ({ x: p.x, y: p.y, id })),
  });
}

/**
 * Arrastra con un dedo de `from` a `to`. `stepDelayMs` espera entre movimientos (como un dedo, un
 * cuadro por movimiento): sin esa pausa Chrome no da por terminado un desplazamiento con scroll-snap
 * (ni ajusta ni avisa `scrollend`), aunque sí sirve para arrastres que no desplazan la página.
 * `holdBeforeEndMs` deja el dedo quieto antes de soltarlo: soltado en pleno movimiento, el toque
 * simulado por CDP a veces deja el riel donde quedó, sin el ajuste del snap, también en una página
 * mínima sin JavaScript (6 de 10 el 24-dic; con 100 ms, 10 de 10). Un dedo real sí se ajusta.
 */
export async function touchDrag(
  page: Page,
  from: Point,
  to: Point,
  steps = 12,
  stepDelayMs = 0,
  holdBeforeEndMs = 0,
) {
  const cdp = await page.context().newCDPSession(page);
  await touch(cdp, 'touchStart', [from]);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await touch(cdp, 'touchMove', [
      { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t },
    ]);
    if (stepDelayMs > 0) await page.waitForTimeout(stepDelayMs);
  }
  if (holdBeforeEndMs > 0) await page.waitForTimeout(holdBeforeEndMs);
  await touch(cdp, 'touchEnd', []);
  await cdp.detach();
}

/** Pellizca con dos dedos en horizontal alrededor de `center`, de `fromGap` a `toGap` píxeles. */
export async function pinch(page: Page, center: Point, fromGap: number, toGap: number, steps = 12) {
  const cdp = await page.context().newCDPSession(page);
  const fingers = (gap: number) => [
    { x: center.x - gap / 2, y: center.y },
    { x: center.x + gap / 2, y: center.y },
  ];
  await touch(cdp, 'touchStart', fingers(fromGap));
  for (let i = 1; i <= steps; i++) {
    await touch(cdp, 'touchMove', fingers(fromGap + ((toGap - fromGap) * i) / steps));
  }
  await touch(cdp, 'touchEnd', []);
  await cdp.detach();
}
