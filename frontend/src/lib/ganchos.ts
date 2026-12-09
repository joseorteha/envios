"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { api, ApiError } from "./api";

/** Ejecuta `fn` cada `ms` mientras la pestaña está visible (y al volver a ella). */
export function useIntervalo(fn: () => void, ms: number | null) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (ms === null) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") ref.current();
    }, ms);
    const alVolver = () => document.visibilityState === "visible" && ref.current();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [ms]);
}

/** Reloj que avanza cada segundo, para textos como "hace 12 s". */
export function useAhora(ms = 1000): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return ahora;
}

interface Consulta<T> {
  datos: T | undefined;
  error: ApiError | null;
  cargando: boolean;
  recargar: () => Promise<void>;
  setDatos: (d: T) => void;
}

/** GET a la API con estado de carga y error. `ruta` null = no consultar todavía. */
export function useConsulta<T>(ruta: string | null, sondeoMs: number | null = null): Consulta<T> {
  // Se guarda la ruta de la respuesta: "cargando" = aún no llega la de la ruta actual.
  const [estado, setEstado] = useState<{ ruta: string | null; datos?: T; error: ApiError | null }>({
    ruta: null,
    error: null,
  });

  type Estado = typeof estado;
  const pedir = useCallback(
    async (r: string): Promise<(prev: Estado) => Estado> => {
      try {
        const datos = await api<T>(r);
        return () => ({ ruta: r, datos, error: null });
      } catch (e) {
        const error = e instanceof ApiError ? e : new ApiError(0, "Algo salió mal. Intenta de nuevo.");
        // Si falla una recarga se conservan los datos que ya había.
        return (prev) => ({ ruta: r, datos: prev.ruta === r ? prev.datos : undefined, error });
      }
    },
    [],
  );

  const recargar = useCallback(async () => {
    if (ruta !== null) setEstado(await pedir(ruta));
  }, [ruta, pedir]);

  useEffect(() => {
    if (ruta === null) return;
    let vigente = true;
    pedir(ruta).then((actualizar) => vigente && setEstado(actualizar));
    return () => {
      vigente = false;
    };
  }, [ruta, pedir]);

  useIntervalo(recargar, ruta === null ? null : sondeoMs);

  const setDatos = useCallback((datos: T) => setEstado({ ruta, datos, error: null }), [ruta]);
  const vigente = estado.ruta === ruta;

  return {
    datos: vigente ? estado.datos : undefined,
    error: vigente ? estado.error : null,
    cargando: ruta !== null && !vigente,
    recargar,
    setDatos,
  };
}

function suscribirTamano(alCambiar: () => void) {
  window.addEventListener("resize", alCambiar);
  return () => window.removeEventListener("resize", alCambiar);
}

/** true en pantallas de escritorio (≥ 64rem, el `lg` de Tailwind). */
export function useEsAncho() {
  return useSyncExternalStore(
    suscribirTamano,
    () => window.matchMedia("(min-width: 64rem)").matches,
    () => false,
  );
}

/** Alto de la ventana en píxeles (se actualiza al girar o cambiar el tamaño). */
export function useAltoVentana() {
  return useSyncExternalStore(
    suscribirTamano,
    () => window.innerHeight,
    () => 800,
  );
}

function suscribirDesplazamiento(avisar: () => void) {
  window.addEventListener("scroll", avisar, { passive: true });
  return () => window.removeEventListener("scroll", avisar);
}

/** true cuando la página ya bajó un poco: la barra superior se separa del contenido (como en iOS y Material). */
export function useDesplazado(): boolean {
  return useSyncExternalStore(
    suscribirDesplazamiento,
    () => window.scrollY > 4,
    () => false,
  );
}
