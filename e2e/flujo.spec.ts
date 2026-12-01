import { test, expect } from '@playwright/test';

// Requiere: docker compose up (VERIFICATION_MODE=AUTO).
test('la portada muestra el buscador de vacantes', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Buscar vacantes' })).toBeVisible();
});

test('un candidato puede registrarse y llegar a Mis CV', async ({ page }) => {
  const correo = `candidato${Date.now()}@prueba.mx`;
  await page.goto('/registro/empleado');
  await page.getByLabel('Nombre', { exact: true }).fill('Ana');
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('Correo').fill(correo);
  await page.getByLabel('Teléfono').fill('5512345678');
  await page.getByLabel('Código postal').fill('06600');
  await page.getByLabel(/Ubicación/).fill('Ciudad de México');
  await page.getByLabel(/Contraseña/).fill('Prueba_12345');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Mis CV' })).toBeVisible();
});

test('el acceso con credenciales incorrectas muestra un error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Correo').fill('nadie@prueba.mx');
  await page.getByLabel('Contraseña').fill('incorrecta123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
});
