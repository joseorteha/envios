import { expect, test } from "@playwright/test";

import { captura, ir } from "./utiles";

const EMAIL = process.env.E2E_EMAIL;
const CLAVE = process.env.E2E_CLAVE;

test.describe("repartidor con sesión", () => {
  test.skip(!EMAIL || !CLAVE, "Falta E2E_EMAIL y E2E_CLAVE (cuenta de repartidor de prueba).");

  test("entra, ve sus pestañas y cambia de sección", async ({ page, isMobile }, info) => {
    await ir(page, "/entrar");
    await page.getByLabel("Correo electrónico").fill(EMAIL!);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE!);
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL(/\/repartidor$/);
    await expect(page.getByRole("heading", { name: "Disponibles" })).toBeVisible();
    await captura(page, info, "disponibles");

    // En celular la navegación es la barra de pestañas de abajo; en computadora, la de arriba.
    const secciones = page.getByRole("navigation", { name: "Secciones" }).filter({ visible: true });
    await expect(secciones).toHaveCount(1);
    await secciones.getByRole("link", { name: isMobile ? "Entregas" : "Mis entregas" }).click();
    await expect(page).toHaveURL(/\/repartidor\/entregas$/);
    await captura(page, info, "entregas");
  });
});
