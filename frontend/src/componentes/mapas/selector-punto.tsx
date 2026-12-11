"use client";

import type L from "leaflet";
import { LocateFixed } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Marker, useMap, useMapEvents } from "react-leaflet";

import { centroZona, redondear6 } from "@/lib/geo";
import type { Configuracion, Punto } from "@/lib/tipos";

import { COLORES, iconoPin, Mapa } from "./base";

export interface SelectorPuntoProps {
  zona: Configuracion;
  valor: Punto | null;
  onCambio: (p: Punto) => void;
  letra: "A" | "B";
  /** Otro punto ya elegido, para mostrarlo de referencia. */
  otro?: { punto: Punto; letra: "A" | "B" } | null;
  alto?: string;
  className?: string;
  /** Lleva el mapa a un punto elegido fuera de él (un lugar guardado); `vez` cambia en cada elección. */
  irA?: { punto: Punto; vez: number } | null;
}

function Interaccion({ onCambio }: { onCambio: (p: Punto) => void }) {
  useMapEvents({
    click(e) {
      onCambio({ lat: redondear6(e.latlng.lat), lng: redondear6(e.latlng.lng) });
    },
  });
  return null;
}

function IrA({ destino }: { destino?: { punto: Punto; vez: number } | null }) {
  const mapa = useMap();
  const vez = destino?.vez;
  useEffect(() => {
    if (destino) mapa.flyTo([destino.punto.lat, destino.punto.lng], 17, { duration: 0.6 });
    // Solo cuando se elige otra vez, no cuando cambia el objeto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vez, mapa]);
  return null;
}

function BotonUbicacion({ onCambio }: { onCambio: (p: Punto) => void }) {
  const mapa = useMap();
  const [estado, setEstado] = useState<"" | "buscando" | "error">("");
  const [mensaje, setMensaje] = useState("");

  function ubicar() {
    if (!("geolocation" in navigator)) {
      setEstado("error");
      setMensaje("Este navegador no puede obtener tu ubicación. Toca el mapa para marcar el punto.");
      return;
    }
    setEstado("buscando");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: redondear6(pos.coords.latitude), lng: redondear6(pos.coords.longitude) };
        onCambio(p);
        mapa.flyTo([p.lat, p.lng], 18, { duration: 0.6 });
        setEstado("");
      },
      (err) => {
        setEstado("error");
        setMensaje(
          err.code === err.PERMISSION_DENIED
            ? "No diste permiso de ubicación. Toca el mapa para marcar el punto."
            : "No pudimos obtener tu ubicación. Toca el mapa para marcar el punto.",
        );
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  }

  return (
    <div className="leaflet-bottom leaflet-right">
      <div className="leaflet-control flex max-w-64 flex-col items-end gap-2">
        {estado === "error" && (
          <p role="alert" className="rounded-xl bg-fondo p-3 text-sm font-semibold text-tinta shadow-lg">
            {mensaje}
          </p>
        )}
        <button
          type="button"
          onClick={ubicar}
          disabled={estado === "buscando"}
          className="btn btn-compacto bg-superficie text-tinta shadow-flota"
        >
          <LocateFixed className={`size-[18px] text-iris ${estado === "buscando" ? "animate-pulse" : ""}`} aria-hidden />
          {estado === "buscando" ? "Buscando…" : "Usar mi ubicación"}
        </button>
      </div>
    </div>
  );
}

export default function SelectorPunto({
  zona,
  valor,
  onCambio,
  letra,
  otro,
  alto = "min(52vh, 440px)",
  className,
  irA,
}: SelectorPuntoProps) {
  const centro = centroZona(zona);
  const marcador = useRef<L.Marker>(null);
  const eventos = useMemo(
    () => ({
      dragend() {
        const ll = marcador.current?.getLatLng();
        if (ll) onCambio({ lat: redondear6(ll.lat), lng: redondear6(ll.lng) });
      },
    }),
    [onCambio],
  );

  return (
    <Mapa
      centro={valor ?? centro}
      zoom={valor ? 17 : 14}
      alto={alto}
      className={className}
      conHoja
      etiqueta={`Mapa para marcar el punto ${letra === "A" ? "de recolección" : "de entrega"}`}
    >
      <Circle
        center={[centro.lat, centro.lng]}
        radius={zona.zona_radio_m}
        pathOptions={{ color: COLORES.iris, weight: 2, dashArray: "4 8", fillOpacity: 0.03 }}
        interactive={false}
      />
      {otro && (
        <Marker
          position={[otro.punto.lat, otro.punto.lng]}
          icon={iconoPin(otro.letra)}
          opacity={0.5}
          interactive={false}
        />
      )}
      {valor && (
        <Marker
          ref={marcador}
          position={[valor.lat, valor.lng]}
          icon={iconoPin(letra)}
          draggable
          eventHandlers={eventos}
          keyboard
          title="Arrastra para ajustar el punto"
        />
      )}
      <Interaccion onCambio={onCambio} />
      <BotonUbicacion onCambio={onCambio} />
      <IrA destino={irA} />
    </Mapa>
  );
}
