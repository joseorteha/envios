"use client";

import { Circle, Marker, Polyline, Tooltip } from "react-leaflet";

import { useRutaCalles } from "@/lib/ruta";
import type { Posicion, Punto, PuntoAproximado } from "@/lib/tipos";

import { COLORES, Encuadre, iconoPin, iconoRadar, iconoRepartidor, Mapa } from "./base";

export interface MapaPedidoProps {
  origen: Punto | PuntoAproximado;
  destino: Punto | PuntoAproximado;
  repartidor?: Posicion | null;
  alto?: number | string;
  className?: string;
  /** Margen en píxeles alrededor de los puntos al encuadrar [horizontal, vertical]. */
  margen?: [number, number];
  conHoja?: boolean;
  /** Píxeles de abajo tapados por la hoja: el encuadre y los controles los respetan. */
  tapado?: number;
  /** Pedido sin repartidor todavía: ondas de radar sobre el punto A. */
  buscando?: boolean;
  /** true en la bolsa de disponibles: se dibuja un área en vez del punto exacto. */
  aproximado?: boolean;
}

function radio(p: Punto | PuntoAproximado) {
  return "radio_m" in p ? p.radio_m : 250;
}

export default function MapaPedido({
  origen,
  destino,
  repartidor,
  alto = 300,
  className,
  margen,
  conHoja,
  tapado,
  buscando,
  aproximado,
}: MapaPedidoProps) {
  const calles = useRutaCalles(origen, destino, !aproximado);
  const puntos = [origen, destino, ...(repartidor ? [repartidor] : [])];
  const clave = `${origen.lat},${origen.lng},${destino.lat},${destino.lng},${repartidor ? 1 : 0},${tapado ?? 0}`;

  return (
    <Mapa centro={origen} alto={alto} className={className} conHoja={conHoja} tapado={tapado} etiqueta="Mapa del recorrido del pedido">
      {calles ? (
        <>
          {/* Ruta por las calles: borde blanco y trazo iris, como en las apps de viaje. */}
          <Polyline positions={calles} pathOptions={{ color: COLORES.blanco, weight: 9, opacity: 0.9, lineCap: "round", lineJoin: "round" }} interactive={false} />
          <Polyline positions={calles} pathOptions={{ color: COLORES.iris, weight: 5, lineCap: "round", lineJoin: "round" }} interactive={false} />
          {/* Tramos a pie entre la calle y cada punto exacto (la ruta llega a la calle más cercana). */}
          <Polyline
            positions={[[[origen.lat, origen.lng], calles[0]], [calles[calles.length - 1], [destino.lat, destino.lng]]]}
            pathOptions={{ color: COLORES.iris, weight: 3, dashArray: "1 7", lineCap: "round" }}
            interactive={false}
          />
        </>
      ) : (
        // Respaldo (o zonas aproximadas): línea punteada directa que solo indica el sentido del viaje.
        <Polyline
          positions={[
            [origen.lat, origen.lng],
            [destino.lat, destino.lng],
          ]}
          pathOptions={{ color: COLORES.tinta, weight: 3, dashArray: "2 9", lineCap: "round", opacity: 0.7 }}
          interactive={false}
        />
      )}
      {buscando && (
        <Marker position={[origen.lat, origen.lng]} icon={iconoRadar} interactive={false} keyboard={false} zIndexOffset={-1000} />
      )}
      {aproximado ? (
        <>
          <Circle
            center={[origen.lat, origen.lng]}
            radius={radio(origen)}
            pathOptions={{ color: COLORES.tinta, weight: 2, fillColor: COLORES.tinta, fillOpacity: 0.1 }}
          >
            <Tooltip>Recoger por aquí (zona aproximada)</Tooltip>
          </Circle>
          <Circle
            center={[destino.lat, destino.lng]}
            radius={radio(destino)}
            pathOptions={{ color: COLORES.tinta, weight: 2, fillColor: COLORES.coral, fillOpacity: 0.4 }}
          >
            <Tooltip>Entregar por aquí (zona aproximada)</Tooltip>
          </Circle>
        </>
      ) : (
        <>
          <Marker position={[origen.lat, origen.lng]} icon={iconoPin("A")} title="Recoger aquí" />
          <Marker position={[destino.lat, destino.lng]} icon={iconoPin("B")} title="Entregar aquí" />
        </>
      )}
      {repartidor && (
        <>
          {repartidor.precision_m && repartidor.precision_m > 15 ? (
            <Circle
              center={[repartidor.lat, repartidor.lng]}
              radius={repartidor.precision_m}
              pathOptions={{ color: COLORES.iris, weight: 1, fillColor: COLORES.iris, fillOpacity: 0.12 }}
              interactive={false}
            />
          ) : null}
          <Marker position={[repartidor.lat, repartidor.lng]} icon={iconoRepartidor} title="Repartidor" />
        </>
      )}
      <Encuadre puntos={puntos} clave={clave} margen={margen} abajo={tapado} />
    </Mapa>
  );
}
