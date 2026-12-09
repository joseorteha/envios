"use client";

import { useEffect } from "react";

import { vibrar } from "@/lib/nativo";

/** Lo que se puede tocar: botones y pestañas de la barra inferior. */
const TOCABLE = ".btn, .pestana";

/**
 * Respuesta al toque como en las apps nativas, para toda la página:
 * - En la app, una vibración ligera al tocar un botón o una pestaña.
 * - En Android (app o navegador), la onda de Material que sale desde el dedo.
 */
export function Tacto() {
  useEffect(() => {
    const raiz = document.documentElement;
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

    // Safari en iPhone solo aplica :active (el botón que se hunde) si hay un oyente de toque.
    const nada = () => undefined;
    document.addEventListener("pointerdown", alPresionar, { passive: true });
    document.addEventListener("touchstart", nada, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", alPresionar);
      document.removeEventListener("touchstart", nada);
    };
  }, []);

  return null;
}
