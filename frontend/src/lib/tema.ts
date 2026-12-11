"use client";

// Apariencia de la app: automática (la del teléfono), clara u oscura. Se guarda en el teléfono.
// El guion de layout.tsx la aplica antes de pintar (sin parpadeo); aquí se cambia y se sigue al
// sistema mientras esté en automática.

import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { useEffect, useSyncExternalStore } from "react";

import { bajoLaBarra } from "./nativo";

export type Tema = "auto" | "claro" | "oscuro";

const CLAVE = "tyv-tema";
const EVENTO = "tyv-tema";
/** Color de la barra del navegador y del fondo detrás de la página, por tema. */
export const FONDO_TEMA = { claro: "#fbf7f1", oscuro: "#110d18" } as const;

const sistemaOscuro = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

export function leerTema(): Tema {
  try {
    const t = localStorage.getItem(CLAVE);
    return t === "claro" || t === "oscuro" ? t : "auto";
  } catch {
    return "auto";
  }
}

function aplicar() {
  const t = leerTema();
  const oscuro = t === "oscuro" || (t === "auto" && sistemaOscuro());
  const raiz = document.documentElement;
  if (oscuro) raiz.dataset.tema = "oscuro";
  else delete raiz.dataset.tema;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  // Una pantalla oscura a propósito (la bienvenida) maneja su propio color mientras está abierta.
  if (meta && !raiz.dataset.barrasOscuras) meta.content = oscuro ? FONDO_TEMA.oscuro : FONDO_TEMA.claro;
  // Iconos de la barra de estado: claros sobre fondo oscuro y al revés.
  if (Capacitor.isNativePlatform() && !raiz.dataset.barrasOscuras && bajoLaBarra()) {
    SystemBars.setStyle({ style: oscuro ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
  }
  window.dispatchEvent(new Event(EVENTO));
}

export function guardarTema(t: Tema) {
  try {
    if (t === "auto") localStorage.removeItem(CLAVE);
    else localStorage.setItem(CLAVE, t);
  } catch {
    /* Sin almacenamiento (modo privado): solo dura esta visita. */
  }
  aplicar();
}

function suscribir(fn: () => void) {
  window.addEventListener(EVENTO, fn);
  return () => window.removeEventListener(EVENTO, fn);
}

/** La preferencia guardada (para el selector del perfil). */
export function useTema(): Tema {
  return useSyncExternalStore(suscribir, leerTema, () => "auto");
}

/** Sigue al teléfono cuando cambia entre claro y oscuro (solo en automática). Va una vez en la app. */
export function useTemaDelSistema() {
  useEffect(() => {
    aplicar();
    const consulta = window.matchMedia("(prefers-color-scheme: dark)");
    const cambio = () => {
      if (leerTema() === "auto") aplicar();
    };
    consulta.addEventListener("change", cambio);
    return () => consulta.removeEventListener("change", cambio);
  }, []);
}
