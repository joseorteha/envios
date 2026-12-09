import { defineConfig, devices } from "@playwright/test";

/**
 * Pruebas de punta a punta (QA) con Playwright: la misma app en un iPhone (WebKit, el motor de
 * Safari), un Android (Chromium) y una computadora. Se corren contra el frontend ya levantado:
 *
 *   E2E_URL=http://localhost:3000 npx playwright test
 *
 * Con E2E_EMAIL y E2E_CLAVE (una cuenta de repartidor de prueba) también se prueba entrar.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Revisar una contraseña tarda (es a propósito): las respuestas del servidor tienen más margen.
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? [["html", { open: "never" }], ["github"]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_URL ?? "http://localhost:3000",
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "iphone", use: { ...devices["iPhone 15"] } },
    { name: "android", use: { ...devices["Pixel 7"] } },
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
  ],
});
