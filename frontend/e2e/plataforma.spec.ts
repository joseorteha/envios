import { expect, test } from "@playwright/test";

import { captura, ir, PLATAFORMA } from "./utiles";

test("la portada carga y marca la plataforma correcta", async ({ page }, info) => {
  await ir(page, "/");
  await expect(page.getByRole("link", { name: "Registrarme" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-plataforma", PLATAFORMA[info.project.name]);
  // En el navegador nunca se activa lo exclusivo de la app.
  await expect(page.locator("html")).not.toHaveAttribute("data-app", /.*/);
  await captura(page, info, "portada");
});

test("iniciar sesión: campos, ojo de contraseña y error claro", async ({ page }, info) => {
  await ir(page, "/entrar");
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();

  const clave = page.getByLabel("Contraseña", { exact: true });
  await clave.fill("una-clave");
  await expect(clave).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await expect(clave).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Ocultar contraseña" }).click();
  await expect(clave).toHaveAttribute("type", "password");

  await page.getByLabel("Correo electrónico").fill("nadie@prueba.test");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
  await captura(page, info, "entrar-error");
});
