import { expect, test } from './support/test';

/** Datos finales del negocio (5-dic-2026) y datos estructurados LocalBusiness. */

test('Contacto muestra dirección, horario y los dos teléfonos, sin correo', async ({ page }) => {
  await page.goto('/contacto');
  const main = page.getByRole('main');
  await expect(
    main
      .getByText('Centro Comercial Arelys, contiguo al Centro de Sonido', { exact: false })
      .first(),
  ).toBeVisible();
  await expect(main.getByText('Cerca del Complejo Cultural de Pérez Zeledón.')).toBeVisible();
  await expect(main.getByText('7:30 a. m. – 6:00 p. m.')).toBeVisible();
  await expect(main.getByText('Cerrado')).toBeVisible();
  await expect(main.getByRole('link', { name: '8565-5646' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\//,
  );
  await expect(main.getByRole('link', { name: '8557-7350' })).toHaveAttribute(
    'href',
    'tel:+50685577350',
  );
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
});

test('las páginas públicas traen el JSON-LD del local con el dominio donde se sirven', async ({
  page,
  baseURL,
}) => {
  await page.goto('/');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const data = JSON.parse(raw ?? '{}');
  const origin = new URL(baseURL!).origin;
  expect(data['@type']).toEqual(['AutoPartsStore', 'MotorcycleRepair']);
  expect(data.url).toBe(`${origin}/`);
  expect(data.address.addressLocality).toBe('San Isidro de El General, Pérez Zeledón');
  expect(data.openingHoursSpecification).toHaveLength(2);
  expect(data.sameAs).toHaveLength(3);
  expect(raw).not.toMatch(/email/i);
});
