import { expect, type Page, type TestInfo } from "@playwright/test";

/** Plataforma que la página debe detectar en cada proyecto de playwright.config.ts. */
export const PLATAFORMA: Record<string, "ios" | "android" | "web"> = {
  iphone: "ios",
  android: "android",
  escritorio: "web",
};

/**
 * Simula estar dentro de la app (Capacitor) antes de que cargue la página: el puente nativo
 * que la app inyecta define window.Capacitor y, en Android, window.androidBridge.
 */
export async function comoApp(page: Page, plataforma: "ios" | "android") {
  await page.addInitScript((p) => {
    const w = window as unknown as Record<string, unknown>;
    w.Capacitor = { getPlatform: () => p, isNativePlatform: () => true };
    if (p === "android") w.androidBridge = { postMessage: () => undefined };
    else w.webkit = { messageHandlers: { bridge: { postMessage: () => undefined } } };
  }, plataforma);
}

/** Guarda una captura en el reporte (para revisar el diseño de cada plataforma). */
export async function captura(page: Page, info: TestInfo, nombre: string) {
  await info.attach(nombre, { body: await page.screenshot({ fullPage: false }), contentType: "image/png" });
}

/** Abre una página y espera a que ya responda a toques (antes, un clic se perdería). */
export async function ir(page: Page, ruta: string) {
  await page.goto(ruta);
  await expect(page.locator("html")).toHaveAttribute("data-listo", "");
}
