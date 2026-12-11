"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";

import { manejarAtras, vibrar } from "@/lib/nativo";
import { INICIO_POR_ROL } from "@/lib/sesion";

/** Pantallas principales: desde aquí "atrás" sale de la app. */
const RAICES = new Set(["/", "/bienvenida", ...Object.values(INICIO_POR_ROL)]);
const PADRES = { "/entrar": "/bienvenida", "/registro": "/bienvenida" };

/**
 * Cómo entra la próxima pantalla en la app de iPhone: "empuje" (se desliza) al avanzar con un
 * toque; "quieta" al cambiar de pestaña o regresar. Se decide al tocar y se aplica al cambiar
 * de ruta: aplicarlo al tocar volvía a animar la pantalla actual y el botón se movía bajo el
 * dedo, así que el primer toque se perdía.
 */
let siguienteEntrada: "empuje" | "quieta" = "quieta";

/** Lo que se puede tocar: botones y pestañas de la barra inferior. */
const TOCABLE = ".btn, .pestana";

/**
 * Respuesta al toque como en las apps nativas, para toda la página:
 * - En la app, una vibración ligera al tocar un botón o una pestaña.
 * - En Android (app o navegador), la onda de Material que sale desde el dedo.
 * - En la app de Android, el botón "atrás" del sistema (ver manejarAtras).
 */
export function Tacto() {
  const router = useRouter();
  const pathname = usePathname();

  // Antes de pintar la pantalla nueva: con empuje se quita la marca y la pantalla entra deslizándose.
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    if (siguienteEntrada === "empuje") delete raiz.dataset.sinEmpuje;
    else raiz.dataset.sinEmpuje = "";
    siguienteEntrada = "quieta";
  }, [pathname]);

  useEffect(() => {
    const raiz = document.documentElement;
    // La página ya responde a toques (React ya tomó el control): las pruebas E2E esperan esto.
    raiz.dataset.listo = "";
    const enApp = "app" in raiz.dataset;
    const android = raiz.dataset.plataforma === "android";
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

    function alPresionar(e: PointerEvent) {
      if (e.button !== 0) return;
      const el = (e.target as Element | null)?.closest<HTMLElement>(TOCABLE);
      if (!el || (el as HTMLButtonElement).disabled) return;

      if (enApp) vibrar(el.classList.contains("pestana") ? "ligero" : "toque");
      if (!android || reducido.matches) return;

      // En las pestañas la onda va en el indicador del icono, como en Material 3.
      const destino = el.querySelector<HTMLElement>(".pestana-icono") ?? el;
      const caja = destino.getBoundingClientRect();
      const lado = Math.hypot(caja.width, caja.height) * 2;
      const capa = document.createElement("span");
      capa.className = "onda-capa";
      capa.setAttribute("aria-hidden", "true");
      const onda = document.createElement("span");
      onda.className = "onda";
      onda.style.cssText = `width:${lado}px;height:${lado}px;left:${e.clientX - caja.left - lado / 2}px;top:${e.clientY - caja.top - lado / 2}px`;
      capa.append(onda);
      destino.append(capa);

      // La onda se desvanece al soltar, pero nunca antes de terminar de crecer.
      const inicio = performance.now();
      const soltar = () => {
        window.removeEventListener("pointerup", soltar);
        window.removeEventListener("pointercancel", soltar);
        window.setTimeout(() => {
          onda.classList.add("onda-sale");
          window.setTimeout(() => capa.remove(), 300);
        }, Math.max(0, 250 - (performance.now() - inicio)));
      };
      window.addEventListener("pointerup", soltar);
      window.addEventListener("pointercancel", soltar);
    }

    const quitarAtras = enApp ? manejarAtras(RAICES, PADRES, (ruta) => router.replace(ruta)) : () => undefined;

    // Animación de "empujar" de iOS: solo al avanzar. Al regresar (gesto o botón) y al cambiar
    // de pestaña la pantalla aparece sin deslizarse, como en las apps nativas.
    const sinEmpuje = () => {
      siguienteEntrada = "quieta";
    };
    const alTocar = (e: PointerEvent) => {
      siguienteEntrada = (e.target as Element | null)?.closest?.(".pestana") ? "quieta" : "empuje";
    };
    window.addEventListener("popstate", sinEmpuje);
    document.addEventListener("pointerdown", alTocar, { capture: true, passive: true });

    // Safari en iPhone solo aplica :active (el botón que se hunde) si hay un oyente de toque.
    const nada = () => undefined;
    document.addEventListener("pointerdown", alPresionar, { passive: true });
    document.addEventListener("touchstart", nada, { passive: true });
    return () => {
      quitarAtras();
      window.removeEventListener("popstate", sinEmpuje);
      document.removeEventListener("pointerdown", alTocar, { capture: true });
      document.removeEventListener("pointerdown", alPresionar);
      document.removeEventListener("touchstart", nada);
    };
  }, [router]);

  return null;
}
