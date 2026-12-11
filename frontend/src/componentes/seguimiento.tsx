"use client";

import { Pause, Play, SignalZero } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { haceCuanto, segundosDesde } from "@/lib/formato";
import { useAhora, useIntervalo } from "@/lib/ganchos";
import { enviarNativo, UbicacionFondo, useEsApp } from "@/lib/nativo";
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
    "chip-mapa inline-flex max-w-full items-center gap-2 rounded-full tema-claro bg-tinta px-3.5 py-2 text-sm font-bold text-blanco shadow-flota";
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

interface Lectura {
  lat: number;
  lng: number;
  precision_m: number;
  /** Hora de la lectura (ms). */
  t: number;
}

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
  const ultima = useRef<Lectura | null>(null);
  /** Hora de la última lectura enviada y momento del último envío. */
  const enviada = useRef(0);
  const enviadaEn = useRef(0);
  const ahora = useAhora();
  const enApp = useEsApp();

  const sinGps = !enApp && typeof navigator !== "undefined" && !("geolocation" in navigator);

  // Envía la lectura más reciente si no se ha enviado ya. Dentro de la app va por la
  // conexión nativa para que siga funcionando con el teléfono bloqueado.
  const enviar = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    enviar.current = async () => {
      const l = ultima.current;
      if (!l || l.t === enviada.current) return;
      const anterior = enviada.current;
      enviada.current = l.t;
      enviadaEn.current = Date.now();
      const datos = {
        lat: Math.round(l.lat * 1e6) / 1e6,
        lng: Math.round(l.lng * 1e6) / 1e6,
        precision_m: Math.round(l.precision_m * 10) / 10,
      };
      const ruta = `pedidos/${pedidoId}/ubicacion/`;
      try {
        const r = enApp
          ? await enviarNativo<Posicion>(ruta, datos)
          : await api<Posicion>(ruta, { metodo: "POST", datos });
        setUltimoEnvio(r.actualizado_en);
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          setActivo(false);
          onTerminado();
        } else {
          enviada.current = anterior; // se reintenta con la siguiente lectura
        }
      }
    };
  }, [pedidoId, onTerminado, enApp]);

  // Seguir la posición del GPS.
  useEffect(() => {
    if (!activo || sinGps) return;
    const recibir = (l: Lectura) => {
      ultima.current = l;
      setError(null);
      onPosicion({ lat: l.lat, lng: l.lng, precision_m: l.precision_m, actualizado_en: new Date(l.t).toISOString() });
    };

    if (enApp) {
      // App: sigue llegando con la pantalla apagada. Como el reloj de la página se frena en
      // segundo plano, aquí mismo se envía cada 10 s.
      let vigente = true;
      let id: string | null = null;
      UbicacionFondo.addWatcher(
        {
          backgroundTitle: "Entrega en curso",
          backgroundMessage: "Toma y Va comparte tu ubicación con el cliente hasta que entregues.",
          requestPermissions: true,
          stale: false,
          distanceFilter: 0,
        },
        (lectura, err) => {
          if (err) {
            setError(
              err.code === "NOT_AUTHORIZED"
                ? "La app no tiene permiso de ubicación. Actívalo en Ajustes para que el cliente vea por dónde vas."
                : "No se pudo obtener tu ubicación. Revisa que el GPS esté encendido.",
            );
            return;
          }
          if (!lectura) return;
          recibir({ lat: lectura.latitude, lng: lectura.longitude, precision_m: lectura.accuracy, t: lectura.time ?? Date.now() });
          if (Date.now() - enviadaEn.current >= CADA_MS) enviar.current();
        },
      )
        .then((w) => {
          if (vigente) id = w;
          else UbicacionFondo.removeWatcher({ id: w });
        })
        .catch(() => setError("No se pudo activar la ubicación de la app."));
      return () => {
        vigente = false;
        if (id) UbicacionFondo.removeWatcher({ id });
      };
    }

    const id = navigator.geolocation.watchPosition(
      (pos) =>
        recibir({ lat: pos.coords.latitude, lng: pos.coords.longitude, precision_m: pos.coords.accuracy, t: pos.timestamp }),
      (err) =>
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Diste que no al permiso de ubicación. Actívalo en el navegador para que el cliente vea por dónde vas."
            : "No se pudo obtener tu ubicación. Revisa que el GPS esté encendido.",
        ),
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [activo, sinGps, onPosicion, enApp]);

  // Pantalla encendida (Wake Lock API), se vuelve a pedir al regresar a la pestaña.
  // En la app no hace falta: la ubicación sigue con la pantalla apagada.
  useEffect(() => {
    if (!activo || enApp || !("wakeLock" in navigator)) return;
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
  }, [activo, enApp]);

  // Enviar la última posición cada 10 s mientras la pantalla está a la vista.
  useIntervalo(() => enviar.current(), activo ? CADA_MS : null);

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
        {enApp
          ? "El cliente ve por dónde vas aunque bloquees el teléfono o abras otra app."
          : "El cliente ve por dónde vas mientras esta pantalla esté abierta; si la apagas o cambias de app, deja de enviarse."}{" "}
        Se apaga sola al entregar y tu recorrido queda guardado con el pedido como respaldo.
      </p>
      {sinGps && <Aviso tipo="error">Este navegador no puede compartir la ubicación.</Aviso>}
      {error && <Aviso tipo="error">{error}</Aviso>}
    </section>
  );
}
