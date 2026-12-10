import { expect, test } from "@playwright/test";

import { captura, comoApp, ir } from "./utiles";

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

  test("app de iPhone: perfil con foto, regreso y título en la barra", async ({ page }, info) => {
    test.skip(info.project.name !== "iphone", "Solo en el proyecto iphone.");
    await comoApp(page, "ios");
    await ir(page, "/entrar");
    await page.getByLabel("Correo electrónico").fill(EMAIL!);
    await page.getByLabel("Contraseña", { exact: true }).fill(CLAVE!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/repartidor$/);

    // Perfil: pantalla empujada con botón de regreso de vidrio.
    await page.getByRole("link", { name: /Mi perfil/ }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole("button", { name: "Regresar" })).toBeVisible();
    // Arriba de todo, el título va grande en la pantalla y no en la barra (aunque Next guarde,
    // oculta, la pantalla anterior con su propio título).
    await expect(page.locator(".barra-superior").filter({ visible: true })).not.toHaveAttribute("data-titulo-visible");

    // Subir una foto (hecha en el navegador) y quitarla.
    const png = await page.evaluate(() => {
      const lienzo = document.createElement("canvas");
      lienzo.width = lienzo.height = 64;
      const ctx = lienzo.getContext("2d")!;
      ctx.fillStyle = "#36278b";
      ctx.fillRect(0, 0, 64, 64);
      return lienzo.toDataURL("image/png").split(",")[1];
    });
    await page.locator('input[type="file"]').setInputFiles({
      name: "foto.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
    await expect(page.getByRole("button", { name: "Quitar foto", exact: true })).toBeVisible();
    // Next deja ocultas las pantallas ya visitadas: se busca solo en lo visible.
    await expect(page.getByRole("link", { name: /Mi perfil/ }).locator("img")).toHaveAttribute("src", /\/api\/fotos\//);
    await captura(page, info, "perfil-con-foto");
    await page.getByRole("button", { name: "Quitar foto", exact: true }).click();
    await expect(page.getByRole("button", { name: "Agregar foto", exact: true })).toBeVisible();

    // Al desplazar, el título grande pasa a la barra.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const barra = page.locator(".barra-superior").filter({ visible: true });
    await expect(barra).toHaveAttribute("data-titulo-visible");
    await expect(barra.locator(".barra-titulo")).toHaveText(/repartidor/i);

    await page.getByRole("button", { name: "Regresar" }).click();
    await expect(page).toHaveURL(/\/repartidor$/);
  });
});
