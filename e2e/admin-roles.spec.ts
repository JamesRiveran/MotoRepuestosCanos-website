import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { expect, test } from './support/test';
import {
  adminCredentials,
  deleteLeftoverTestProducts,
  E2E_SKU_PREFIX,
  MISSING_CREDENTIALS,
  signIn,
} from './support/admin';
import {
  createTestEmployee,
  deleteLeftoverTestEmployees,
  E2E_STAFF_PREFIX,
  rolesNotReady,
  signedClient,
  testStaffEmail,
} from './support/staff';

/*
 * Roles del panel (requerimientos v2.14) contra la base real y la Edge Function panel-accesos.
 * Crea empleados «e2e-empleado-…@example.com» con contraseña temporal (nunca invitaciones reales)
 * y productos «E2E-ROLES-…»; los borra al terminar cada prueba y al final, aunque algo falle.
 * Si las migraciones o la función no están, se omite.
 */
const credentials = adminCredentials();
test.skip(!credentials, MISSING_CREDENTIALS);
test.describe.configure({ mode: 'serial' });

const SKU_PREFIX = `${E2E_SKU_PREFIX}ROLES-`;
/** Solo los empleados de este archivo (otros archivos crean los suyos en paralelo). */
const STAFF_PREFIX = `${E2E_STAFF_PREFIX}roles-`;
const newPassword = () => `E2e-${randomUUID()}`;

/** Sin migraciones o sin función no se pudo crear nada: la limpieza solo corre si están. */
let ready = false;

test.beforeAll(async () => {
  const reason = credentials ? await rolesNotReady(credentials) : null;
  ready = reason === null;
  test.skip(reason !== null, reason ?? '');
});

const cleanUp = async () => {
  if (!credentials || !ready) return;
  await deleteLeftoverTestEmployees(credentials, STAFF_PREFIX);
  await deleteLeftoverTestProducts(credentials, SKU_PREFIX);
};
test.afterEach(cleanUp);
test.afterAll(cleanUp);

async function employeeSignIn(page: Page, email: string, password: string) {
  await page.goto('/admin/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: /Ingresar/ }).click();
}

test('Accesos: alta con contraseña temporal, cambio obligatorio, secciones y desactivar', async ({
  page,
  browser,
}) => {
  const email = testStaffEmail('roles-ui');
  const name = 'Prueba E2E UI';
  await signIn(page, credentials!);
  await page.getByRole('link', { name: 'Accesos' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Accesos' })).toBeVisible();

  // Alta con contraseña temporal: se muestra una vez
  await page.getByRole('button', { name: 'Agregar empleado' }).click();
  const add = page.getByRole('dialog', { name: 'Agregar empleado' });
  await add.getByRole('textbox', { name: 'Nombre' }).fill(name);
  await add.getByRole('textbox', { name: 'Correo' }).fill(email);
  await add.getByLabel(/Contraseña temporal/).check();
  await add.getByRole('button', { name: 'Agregar' }).click();
  const shown = page.getByRole('dialog', { name: `Contraseña temporal de ${name}` });
  const temporary = (await shown.getByTestId('contrasena-temporal').textContent())?.trim() ?? '';
  expect(temporary.length).toBeGreaterThanOrEqual(12);
  await shown.getByRole('button', { name: 'Listo' }).click();

  // Sin secciones todavía: el empleado entra, cambia la contraseña y ve el aviso
  const card = page.getByRole('article', { name });
  await expect(card.getByText('Contraseña temporal sin cambiar')).toBeVisible();
  const employee = await (await browser.newContext()).newPage();
  await employeeSignIn(employee, email, temporary);
  await expect(
    employee.getByRole('heading', { name: 'Cambia tu contraseña temporal' }),
  ).toBeVisible();
  const password = newPassword();
  await employee.getByLabel('Nueva contraseña').fill(password);
  await employee.getByLabel('Repite la contraseña').fill(password);
  await employee.getByRole('button', { name: 'Guardar contraseña' }).click();
  await expect(
    employee.getByRole('heading', { name: 'Todavía no tienes secciones activas' }),
  ).toBeVisible();

  // El administrador le activa «Subir y editar fotos» (y «Ver productos» se agrega sola)
  const photos = card.getByRole('checkbox', { name: 'Subir y editar fotos' });
  await photos.click();
  await expect(photos).toBeChecked();
  await expect(page.getByText('Secciones actualizadas.')).toBeVisible();
  await expect(card.getByRole('checkbox', { name: 'Ver productos' })).toBeChecked();
  await expect(card.getByRole('checkbox', { name: 'Ver productos' })).toBeDisabled();

  // El empleado ve productos sin stock, sin crear ni eliminar; Accesos y «Nuevo» no le abren
  await employee.reload();
  await expect(employee.getByRole('heading', { level: 1, name: 'Productos' })).toBeVisible();
  await expect(employee.getByRole('columnheader', { name: 'Stock' })).toHaveCount(0);
  await expect(employee.getByRole('link', { name: 'Nuevo producto' })).toHaveCount(0);
  await expect(employee.getByRole('button', { name: /^Eliminar / })).toHaveCount(0);
  await expect(employee.getByRole('link', { name: 'Accesos' })).toHaveCount(0);
  for (const path of ['/admin/accesos', '/admin/productos/nuevo']) {
    await employee.goto(path);
    await expect(
      employee.getByRole('heading', { name: 'No tienes acceso a esta sección' }),
    ).toBeVisible();
  }

  // Desactivar: el empleado ve el aviso; después no puede ingresar
  await card.getByRole('button', { name: 'Desactivar' }).click();
  await page
    .getByRole('dialog', { name: `¿Desactivar a ${name}?` })
    .getByRole('button', { name: 'Sí, desactivar' })
    .click();
  await expect(card.getByText('Desactivado')).toBeVisible();
  await employee.goto('/admin');
  await expect(employee.getByRole('heading', { name: 'Tu acceso está desactivado' })).toBeVisible();
  await employee.context().clearCookies();
  await employee.evaluate(() => localStorage.clear());
  await employeeSignIn(employee, email, password);
  await expect(employee.getByRole('alert')).toContainText('Tu acceso está desactivado');

  // Retirar
  await card.getByRole('button', { name: 'Retirar' }).click();
  await page
    .getByRole('dialog', { name: `¿Retirar a ${name}?` })
    .getByRole('button', { name: 'Sí, retirar' })
    .click();
  await expect(page.getByText('Empleado retirado.')).toBeVisible();
  await expect(card).toHaveCount(0);
  await employee.context().close();
});

test('invitación por correo (simulada): éxito y aviso del límite de envío', async ({ page }) => {
  await signIn(page, credentials!);
  await page.goto('/admin/accesos');
  // Nunca se manda una invitación real desde las pruebas: se responde en lugar de la función
  let reply: { status: number; body: object } = { status: 429, body: { error: 'limite_correo' } };
  await page.route('**/functions/v1/panel-accesos', (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fallback()
      : route.fulfill({ status: reply.status, json: reply.body }),
  );
  await page.getByRole('button', { name: 'Agregar empleado' }).click();
  const add = page.getByRole('dialog', { name: 'Agregar empleado' });
  await add.getByRole('textbox', { name: 'Nombre' }).fill('Invitación simulada');
  await add.getByRole('textbox', { name: 'Correo' }).fill(testStaffEmail('roles-invitacion'));
  await expect(add.getByLabel('Invitación por correo')).toBeChecked();
  await add.getByRole('button', { name: 'Agregar' }).click();
  await expect(add.getByRole('alert')).toContainText('límite de envío de correos');
  await add.getByRole('button', { name: 'Usar contraseña temporal' }).click();
  await expect(add.getByLabel(/Contraseña temporal/)).toBeChecked();

  reply = { status: 200, body: { userId: randomUUID(), mode: 'invitacion' } };
  await add.getByLabel('Invitación por correo').check();
  await add.getByRole('button', { name: 'Agregar' }).click();
  await expect(
    page.getByText(/^Invitación enviada a e2e-empleado-roles-invitacion-/),
  ).toBeVisible();
});

test('la base hace cumplir los módulos aunque la pantalla no se use', async () => {
  // Producto de prueba creado por el administrador, con stock 5 y oculto
  const admin = await signedClient(credentials!);
  const employee = await createTestEmployee(credentials!, 'roles-base', [
    'productos.ver',
    'fotos.editar',
  ]);
  const id = randomUUID();
  const sku = `${SKU_PREFIX}${Date.now()}`;
  try {
    const { data: category } = await admin.from('categories').select('id').limit(1).single();
    const { error: saveError } = await admin.rpc('admin_save_product', {
      p_id: id,
      p_sku: sku,
      p_name: 'Producto de prueba E2E roles',
      p_description: null,
      p_base_price: 1000,
      p_tax_rate: 0,
      p_stock: 5,
      p_is_active: false,
      p_size: null,
      p_colors: [],
      p_image_path: null,
      p_category_ids: [category!.id],
      p_tag_names: [],
    });
    expect(saveError).toBeNull();

    // Con la contraseña temporal sin cambiar no tiene ningún permiso
    const client = await signedClient({
      email: employee.email,
      password: employee.temporaryPassword,
    });
    const { data: before } = await client.rpc('has_permission', { p_module: 'productos.ver' });
    expect(before).toBe(false);
    const { error: passwordError } = await client.auth.updateUser({ password: newPassword() });
    expect(passwordError).toBeNull();
    const { data: after } = await client.rpc('has_permission', { p_module: 'productos.ver' });
    expect(after).toBe(true);

    // Ve el producto oculto pero no su stock (ni en la tabla ni en admin_products)
    const { data: rows, error: listError } = await client
      .rpc('admin_products', { category_ids: null })
      .eq('id', id)
      .select('name, stock, stock_status');
    expect(listError).toBeNull();
    expect(rows).toEqual([
      { name: 'Producto de prueba E2E roles', stock: null, stock_status: null },
    ]);
    const { error: stockError } = await client.from('products').select('stock').eq('id', id);
    expect(stockError?.code).toBe('42501');

    // Sin «Editar», «Publicar» ni «Eliminar»: la base lo rechaza
    const { error: nameError } = await client.from('products').update({ name: 'X' }).eq('id', id);
    expect(nameError?.code).toBe('42501');
    const { error: publishError } = await client
      .from('products')
      .update({ is_active: true })
      .eq('id', id);
    expect(publishError?.code).toBe('42501');
    const { data: deleted } = await client.from('products').delete().eq('id', id).select('id');
    expect(deleted ?? []).toHaveLength(0);
    const { error: insertError } = await client
      .from('products')
      .insert({ id: randomUUID(), sku: `${sku}-B`, name: 'X', base_price: 1 });
    expect(insertError?.code).toBe('42501');

    // Con «Fotos», guardar solo cambia la foto: el resto se conserva (D2)
    const image = `products/${id}/${randomUUID()}.webp`;
    const { error: photoError } = await client.rpc('admin_save_product', {
      p_id: id,
      p_sku: 'CAMBIADO',
      p_name: 'Cambiado',
      p_description: 'Cambiado',
      p_base_price: 1,
      p_tax_rate: 13,
      p_stock: 999,
      p_is_active: true,
      p_size: null,
      p_colors: [],
      p_image_path: image,
      p_category_ids: [],
      p_tag_names: ['cambiado'],
    });
    expect(photoError).toBeNull();
    await client.auth.signOut();

    const { data: saved } = await admin
      .rpc('admin_products', { category_ids: null })
      .eq('id', id)
      .select('sku, name, base_price, tax_rate, price, stock, is_active, image_path');
    expect(saved).toEqual([
      {
        sku,
        name: 'Producto de prueba E2E roles',
        base_price: 1000,
        tax_rate: 0,
        price: 1000,
        stock: 5,
        is_active: false,
        image_path: image,
      },
    ]);
  } finally {
    await admin.auth.signOut();
  }
});
