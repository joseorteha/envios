import { expect, test } from "@playwright/test";

import { captura, comoApp, ir, PLATAFORMA } from "./utiles";

// Lo que solo pasa dentro de la app de Android o iPhone (simulada).
test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name === "escritorio", "La app solo existe en celular.");
  await comoApp(page, PLATAFORMA[info.project.name] as "ios" | "android");
});

test("la app abre en la bienvenida, no en la portada web", async ({ page }, info) => {
  await ir(page, "/");
  await expect(page).toHaveURL(/\/bienvenida$/);
  await expect(page.locator("html")).toHaveAttribute("data-app", "");
  await expect(page.getByRole("heading", { name: "Envíos y recolección en Zongolica" })).toBeVisible();
  await captura(page, info, "bienvenida");
});

test("de la bienvenida a iniciar sesión y de regreso", async ({ page }, info) => {
  await ir(page, "/bienvenida");
  await page.getByRole("link", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  const regresar = page.getByRole("link", { name: "Regresar" });
  await expect(regresar).toBeVisible();
  // La ilustración de la web no se repite dentro de la app.
  await expect(page.getByRole("link", { name: "Ir al inicio" })).toBeHidden();
  await captura(page, info, "entrar-app");
  await regresar.click();
  await expect(page).toHaveURL(/\/bienvenida$/);
});

test("crear cuenta desde la bienvenida", async ({ page }) => {
  await ir(page, "/bienvenida");
  await page.getByRole("link", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/registro$/);
  await expect(page.getByRole("heading", { name: "Crear cuenta" })).toBeVisible();
});
