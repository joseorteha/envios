"use client";

import { Circle, Tooltip } from "react-leaflet";

import type { Configuracion, PedidoDisponible } from "@/lib/tipos";

import { COLORES, Encuadre, Mapa } from "./base";

export interface MapaDisponiblesProps {
  zona: Configuracion;
  pedidos: PedidoDisponible[];
  onElegir: (id: number) => void;
}

/** Esquinas del cuadro que contiene el círculo: así el encuadre muestra la zona completa y su alrededor. */
function bordes(lat: number, lng: number, radio: number) {
  const dLat = radio / 111_320;
  const dLng = radio / (111_320 * Math.cos((lat * Math.PI) / 180));
  return [
    { lat: lat - dLat, lng: lng - dLng },
    { lat: lat + dLat, lng: lng + dLng },
  ];
}

/** Bolsa de disponibles: solo zonas aproximadas de recolección (no la dirección exacta). */
export default function MapaDisponibles({ zona, pedidos, onElegir }: MapaDisponiblesProps) {
  const centro = { lat: Number(zona.zona_centro_lat), lng: Number(zona.zona_centro_lng) };
  return (
    <Mapa centro={centro} zoom={15} alto="min(62vh, 520px)" etiqueta="Mapa de solicitudes disponibles">
      {pedidos.map((p) => (
        <Circle
          key={p.id}
          center={[p.origen.lat, p.origen.lng]}
          radius={p.origen.radio_m}
          pathOptions={{ color: COLORES.tinta, weight: 2, fillColor: COLORES.coral, fillOpacity: 0.22 }}
          eventHandlers={{ click: () => onElegir(p.id) }}
        >
          <Tooltip direction="top">
            {p.folio} · recoger por aquí{p.zona_origen ? ` (${p.zona_origen})` : ""}
          </Tooltip>
        </Circle>
      ))}
      <Encuadre puntos={pedidos.flatMap((p) => bordes(p.origen.lat, p.origen.lng, p.origen.radio_m))} clave={pedidos.map((p) => p.id).join(",")} />
    </Mapa>
  );
}
