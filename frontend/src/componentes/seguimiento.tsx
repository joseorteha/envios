"use client";

import { Pause, Play, SignalZero } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { haceCuanto, segundosDesde } from "@/lib/formato";
import { useAhora, useIntervalo } from "@/lib/ganchos";
import type { Posicion, Recorrido, Seguimiento } from "@/lib/tipos";

import { Aviso, Boton, PuntoVivo } from "./ui";

/** Sin noticias del repartidor después de este tiempo se avisa "Sin señal". */
const SIN_SENAL_S = 60;
const CADA_MS = 10_000;

/** Cliente y administrador: consulta la última posición cada 10 s. */
export function useSeguimiento(pedidoId: number, activo: boolean) {
  const [posicion, setPosicion] = useState<Posicion | null>(null);
  const consultar = () =>
    api<Seguimiento>(`pedidos/${pedidoId}/ubicacion/`)
      .then((s) => setPosicion(s.posicion))
      .catch(() => undefined);
  useEffect(() => {
    if (activo) consultar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedidoId, activo]);
  useIntervalo(consultar, activo ? CADA_MS : null);
  return activo ? posicion : null;
}

/** El camino ya guardado se vuelve a pedir cada 30 s; el punto en vivo se agrega en el mapa. */
const RECORRIDO_CADA_MS = 30_000;

/**
 * Camino real del repartidor: se actualiza mientras el pedido está en curso y se pide
 * una vez cuando ya terminó (queda guardado como respaldo).
 */
export function useRecorrido(pedidoId: number, enCurso: boolean, terminado: boolean) {
  const [recorrido, setRecorrido] = useState<Recorrido | null>(null);
  const consultar = () =>
    api<Recorrido>(`pedidos/${pedidoId}/recorrido/`)
      .then(setRecorrido)
      .catch(() => undefined);
  useEffect(() => {
    if (enCurso || terminado) consultar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedidoId, enCurso, terminado]);
  useIntervalo(consultar, enCurso ? RECORRIDO_CADA_MS : null);
  return enCurso || terminado ? recorrido : null;
}

/** Chip que va encima del mapa: en vivo (iris con latido), sin señal (ámbar) o esperando. */
export function EstadoSenal({ posicion }: { posicion: Posicion | null }) {
  const ahora = useAhora();
  const base =
    "inline-flex max-w-full items-center gap-2 rounded-full bg-tinta px-3.5 py-2 text-sm font-bold text-blanco shadow-flota";
  if (!posicion) {
    return (
      <p className={base} role="status">
        <SignalZero className="size-4 shrink-0 text-blanco/70" aria-hidden />
        <span className="truncate">Esperando ubicación del repartidor</span>
      </p>
    );
  }
  const viejo = segundosDesde(posicion.actualizado_en, ahora) > SIN_SENAL_S;
  return (
    <p className={base} role="status">
      {viejo ? <SignalZero className="size-4 shrink-0 text-ambar" aria-hidden /> : <PuntoVivo />}
      <span className="truncate">
        {viejo ? "Sin señal" : "En vivo"} · {haceCuanto(posicion.actualizado_en, ahora)}
      </span>
    </p>
  );
}

type WakeLockSentinelLike = { release: () => Promise<void> };

/**
 * Repartidor: comparte su ubicación mientras el pedido está en recolección o en camino
 * y la app está abierta. Mantiene la pantalla encendida si el navegador lo permite.
 */
export function CompartirUbicacion({
  pedidoId,
  onPosicion,
  onTerminado,
}: {
  pedidoId: number;
  onPosicion: (p: Posicion) => void;
  onTerminado: () => void;
}) {
  const [activo, setActivo] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ultimoEnvio, setUltimoEnvio] = useState<string | null>(null);
  const ultima = useRef<GeolocationPosition | null>(null);
  const enviada = useRef<number>(0);
  const ahora = useAhora();

  const sinGps = typeof navigator !== "undefined" && !("geolocation" in navigator);

  // Seguir la posición del GPS.
  useEffect(() => {
    if (!activo || sinGps) return;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        ultima.current = pos;
        setError(null);
        onPosicion({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          precision_m: pos.coords.accuracy,
          actualizado_en: new Date(pos.timestamp).toISOString(),
        });
      },
      (err) =>
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Diste que no al permiso de ubicación. Actívalo en el navegador para que el cliente vea por dónde vas."
            : "No se pudo obtener tu ubicación. Revisa que el GPS esté encendido.",
        ),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [activo, sinGps, onPosicion]);

  // Pantalla encendida (Wake Lock API), se vuelve a pedir al regresar a la pestaña.
  useEffect(() => {
    if (!activo || !("wakeLock" in navigator)) return;
    let candado: WakeLockSentinelLike | null = null;
    const pedir = async () => {
      try {
        candado = await (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<WakeLockSentinelLike> } }).wakeLock.request("screen");
      } catch {
        /* sin permiso o batería baja: se sigue sin él */
      }
    };
    pedir();
    const alVolver = () => document.visibilityState === "visible" && pedir();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      candado?.release().catch(() => undefined);
    };
  }, [activo]);

  // Enviar la última posición cada 10 s (solo si hay una nueva).
  useIntervalo(
    async () => {
      const pos = ultima.current;
      if (!pos || pos.timestamp === enviada.current) return;
      try {
        const r = await api<Posicion>(`pedidos/${pedidoId}/ubicacion/`, {
          metodo: "POST",
          datos: {
            lat: Math.round(pos.coords.latitude * 1e6) / 1e6,
            lng: Math.round(pos.coords.longitude * 1e6) / 1e6,
            precision_m: Math.round(pos.coords.accuracy * 10) / 10,
          },
        });
        enviada.current = pos.timestamp;
        setUltimoEnvio(r.actualizado_en);
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          setActivo(false);
          onTerminado();
        }
      }
    },
    activo ? CADA_MS : null,
  );

  const fallando = activo && (!!error || sinGps);
  return (
    <section aria-label="Tu ubicación" className="flex flex-col gap-3 border-t border-borde pt-5">
      <div className="flex items-center gap-3">
        {activo && !fallando ? (
          <PuntoVivo />
        ) : (
          <span aria-hidden className={`size-2.5 rounded-full ${fallando ? "bg-alto" : "bg-gris-2"}`} />
        )}
        <p className="min-w-0 flex-1 font-bold" role="status">
          {fallando
            ? "No se está compartiendo tu ubicación"
            : activo
              ? ultimoEnvio
                ? `Compartiendo · enviada ${haceCuanto(ultimoEnvio, ahora)}`
                : "Compartiendo tu ubicación…"
              : "Ubicación en pausa"}
        </p>
        <Boton
          variante="secundario"
          tamano="compacto"
          onClick={() => setActivo(!activo)}
          aria-label={activo ? "Pausar ubicación" : "Reanudar ubicación"}
        >
          {activo ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          {activo ? "Pausar" : "Reanudar"}
        </Boton>
      </div>
      <p className="text-sm text-gris">
        El cliente ve por dónde vas mientras esta pantalla esté abierta; si la apagas o cambias de app, deja de
        enviarse. Se apaga sola al entregar y tu recorrido queda guardado con el pedido como respaldo.
      </p>
      {sinGps && <Aviso tipo="error">Este navegador no puede compartir la ubicación.</Aviso>}
      {error && <Aviso tipo="error">{error}</Aviso>}
    </section>
  );
}
