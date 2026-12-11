"use client";

import { MotionConfig } from "motion/react";
import { useEffect } from "react";

import { SesionProvider } from "@/lib/sesion";
import { useTemaDelSistema } from "@/lib/tema";

import { AvisosProvider } from "./avisos";
import { Monitoreo } from "./monitoreo";
import { Tacto } from "./tacto";

export function Proveedores({ children }: { children: React.ReactNode }) {
  useTemaDelSistema();
  useEffect(() => {
    // El service worker solo en producción: en desarrollo guardaría archivos viejos.
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Tacto />
      <Monitoreo />
      <SesionProvider>
        <AvisosProvider>{children}</AvisosProvider>
      </SesionProvider>
    </MotionConfig>
  );
}
