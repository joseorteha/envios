"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, useMap, ZoomControl } from "react-leaflet";

import type { Punto } from "@/lib/tipos";

/** Mismos valores que los tokens de globals.css (Leaflet necesita colores literales). */
export const COLORES = {
  tinta: "#211735",
  iris: "#36278b",
  coral: "#ff795d",
  blanco: "#ffffff",
  gris: "#8b8197",
};

/**
 * Pines como en las apps de viaje: A (recoger) es un cuadro tinta y B (entregar) un círculo coral.
 * Las mismas formas aparecen en la ruta de las tarjetas.
 */
export function iconoPin(letra: string) {
  const esA = letra === "A";
  const marca = esA
    ? `<rect x="6" y="6" width="24" height="24" rx="5" fill="${COLORES.tinta}" stroke="${COLORES.blanco}" stroke-width="3"/>`
    : `<circle cx="18" cy="18" r="13" fill="${COLORES.coral}" stroke="${COLORES.tinta}" stroke-width="3"/>`;
  return L.divIcon({
    className: "pin-mapa",
    iconSize: [36, 50],
    iconAnchor: [18, 48],
    html: `<svg width="36" height="50" viewBox="0 0 36 50" aria-hidden="true" style="filter:drop-shadow(0 3px 5px rgb(33 23 53 / .3))">
      <path d="M18 30v17" stroke="${COLORES.tinta}" stroke-width="3" stroke-linecap="round"/>
      ${marca}
      <text x="18" y="23.5" text-anchor="middle" font-size="14" font-weight="800" fill="${esA ? COLORES.blanco : COLORES.tinta}" font-family="system-ui,sans-serif">${letra}</text>
    </svg>`,
  });
}

/** Repartidor: punto tinta con latido iris (ver .pin-repartidor en globals.css). */
export const iconoRepartidor = L.divIcon({
  className: "pin-mapa",
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  html: `<span class="pin-repartidor"></span>`,
});

/** Radar sobre el punto A mientras el pedido busca repartidor (ver .radar en globals.css). */
export const iconoRadar = L.divIcon({
  className: "pin-mapa",
  iconSize: [220, 220],
  iconAnchor: [110, 110],
  html: `<span class="radar"><i></i><i></i><i></i></span>`,
});

export function Capas() {
  return (
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      maxZoom={19}
    />
  );
}

/** Ajusta la vista para que se vean todos los puntos. */
export function Encuadre({
  puntos,
  clave,
  margen = [48, 48],
  abajo = 0,
}: {
  puntos: Punto[];
  clave: string;
  margen?: [number, number];
  /** Píxeles de mapa tapados abajo (por la hoja): el encuadre los deja libres. */
  abajo?: number;
}) {
  const mapa = useMap();
  const primera = useRef(true);
  useEffect(() => {
    if (!puntos.length) return;
    // El primer encuadre va sin animación: si un vuelo se interrumpe al cargar,
    // las teselas y los pines pueden quedar desfasados.
    const animar = !primera.current;
    primera.current = false;
    mapa.invalidateSize({ pan: false });
    if (puntos.length === 1) mapa.setView([puntos[0].lat, puntos[0].lng], 17, { animate: animar });
    else {
      const limites = L.latLngBounds(puntos.map((p) => [p.lat, p.lng]));
      const opciones = {
        paddingTopLeft: margen,
        paddingBottomRight: [margen[0], margen[1] + abajo] as [number, number],
        maxZoom: 17,
      };
      if (animar) mapa.flyToBounds(limites, { ...opciones, duration: 0.6 });
      else mapa.fitBounds(limites, { ...opciones, animate: false });
    }
    // Solo cuando cambia la clave (no en cada posición nueva del repartidor).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, mapa]);
  return null;
}

/** Recalcula el tamaño si el contenedor cambia (p. ej. al pasar de celular a escritorio). */
function AlCambiarTamano() {
  const mapa = useMap();
  useEffect(() => {
    const el = mapa.getContainer();
    const obs = new ResizeObserver(() => mapa.invalidateSize());
    obs.observe(el);
    return () => obs.disconnect();
  }, [mapa]);
  return null;
}

export function Mapa({
  centro,
  zoom = 15,
  alto = 320,
  etiqueta,
  className = "rounded-[var(--radius-tarjeta)]",
  conHoja = false,
  tapado,
  children,
}: {
  centro: Punto;
  zoom?: number;
  alto?: number | string;
  etiqueta: string;
  className?: string;
  /** El mapa va arriba de una hoja que lo tapa por abajo: los controles se acomodan abajo-izquierda y suben. */
  conHoja?: boolean;
  /** Píxeles tapados por la hoja (sube los controles de abajo hasta ahí). */
  tapado?: number;
  children: React.ReactNode;
}) {
  return (
    // `isolate`: los z-index internos de Leaflet no compiten con el encabezado ni con lo que va encima del mapa.
    <div
      role="region"
      aria-label={etiqueta}
      className={`isolate overflow-hidden ${conHoja ? "mapa-con-hoja" : ""} ${className}`}
      style={{ height: alto, ...(tapado !== undefined ? { ["--tapado" as string]: `${tapado}px` } : {}) }}
    >
      <MapContainer
        center={[centro.lat, centro.lng]}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
        zoomControl={false}
      >
        <ZoomControl position={conHoja ? "bottomleft" : "topleft"} />
        <Capas />
        <AlCambiarTamano />
        {children}
      </MapContainer>
    </div>
  );
}
