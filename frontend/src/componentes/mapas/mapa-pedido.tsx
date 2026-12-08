"use client";

import { Circle, Marker, Polyline, Tooltip } from "react-leaflet";

import { distanciaM } from "@/lib/geo";
import { type Trazo, useRutaCalles, useRutaRestante } from "@/lib/ruta";
import type { Posicion, Punto, PuntoAproximado, PuntoRecorrido } from "@/lib/tipos";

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
  /** Camino real que ya siguió el repartidor (guardado en el servidor). */
  recorrido?: PuntoRecorrido[] | null;
  /** Parada a la que va el repartidor ahora (A o B); con ella se dibuja lo que le falta. */
  siguiente?: Punto | null;
}

/** Entre dos puntos guardados con más de este tiempo, no hubo señal: ese tramo va punteado. */
const HUECO_S = 60;

/** Separa el camino en tramos continuos y en saltos sin señal (línea recta, no se sabe por dónde fue). */
function tramos(puntos: { lat: number; lng: number; t: number }[]) {
  const continuos: Trazo[] = [];
  const huecos: Trazo[] = [];
  let actual: Trazo = [];
  puntos.forEach((p, i) => {
    const previo = puntos[i - 1];
    if (previo && (p.t - previo.t) / 1000 > HUECO_S) {
      if (actual.length > 1) continuos.push(actual);
      huecos.push([
        [previo.lat, previo.lng],
        [p.lat, p.lng],
      ]);
      actual = [];
    }
    actual.push([p.lat, p.lng]);
  });
  if (actual.length > 1) continuos.push(actual);
  return { continuos, huecos };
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
  recorrido,
  siguiente,
}: MapaPedidoProps) {
  const calles = useRutaCalles(origen, destino, !aproximado);
  const restante = useRutaRestante(repartidor && siguiente ? repartidor : null, siguiente ?? null);

  // Camino real: lo guardado más la posición en vivo al final.
  const camino = (recorrido ?? []).map((p) => ({ lat: p.lat, lng: p.lng, t: Date.parse(p.registrado_en) }));
  const ultimo = camino[camino.length - 1];
  if (repartidor && siguiente && (!ultimo || distanciaM(ultimo, repartidor) > 5)) {
    camino.push({ lat: repartidor.lat, lng: repartidor.lng, t: Date.parse(repartidor.actualizado_en) });
  }
  const { continuos, huecos } = tramos(camino);
  const hayCamino = camino.length > 1;
  const terminado = !siguiente && hayCamino;
  const colorCamino = terminado ? COLORES.tinta : COLORES.gris;

  // La ruta sugerida A → B: normal antes del viaje; tenue mientras va por el paquete o, ya
  // entregado, para comparar con el camino real; oculta cuando lleva el paquete (la reemplaza lo que falta).
  const haciaB = !!siguiente && siguiente.lat === destino.lat && siguiente.lng === destino.lng;
  const planeada = haciaB ? "oculta" : siguiente || terminado ? "tenue" : "normal";

  const puntos = [origen, destino, ...(repartidor ? [repartidor] : []), ...(terminado ? camino : [])];
  const clave = `${origen.lat},${origen.lng},${destino.lat},${destino.lng},${repartidor ? 1 : 0},${tapado ?? 0},${terminado ? camino.length : 0}`;

  return (
    <Mapa centro={origen} alto={alto} className={className} conHoja={conHoja} tapado={tapado} etiqueta="Mapa del recorrido del pedido">
      {planeada === "oculta" ? null : calles && planeada === "tenue" ? (
        <Polyline
          positions={calles}
          pathOptions={{ color: COLORES.iris, weight: 4, opacity: 0.5, dashArray: "6 9", lineCap: "round", lineJoin: "round" }}
          interactive={false}
        />
      ) : calles ? (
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
      {/* Por dónde ya pasó el repartidor: gris durante el viaje (como el tramo ya andado en las apps
          de viaje) y tinta cuando terminó; los saltos sin señal van punteados. */}
      {continuos.map((t, i) => (
        <Polyline
          key={`borde-${i}`}
          positions={t}
          pathOptions={{ color: COLORES.blanco, weight: 8, opacity: 0.9, lineCap: "round", lineJoin: "round" }}
          interactive={false}
        />
      ))}
      {continuos.map((t, i) => (
        <Polyline
          key={`camino-${i}`}
          positions={t}
          pathOptions={{ color: colorCamino, weight: 4.5, opacity: 0.9, lineCap: "round", lineJoin: "round" }}
          interactive={false}
        />
      ))}
      {huecos.map((t, i) => (
        <Polyline
          key={`hueco-${i}`}
          positions={t}
          pathOptions={{ color: colorCamino, weight: 3, opacity: 0.7, dashArray: "2 8", lineCap: "round" }}
          interactive={false}
        />
      ))}
      {/* Lo que le falta: de donde va hasta su siguiente parada, por calles. */}
      {repartidor && siguiente && restante && (
        <>
          <Polyline positions={restante} pathOptions={{ color: COLORES.blanco, weight: 9, opacity: 0.9, lineCap: "round", lineJoin: "round" }} interactive={false} />
          <Polyline positions={restante} pathOptions={{ color: COLORES.iris, weight: 5, lineCap: "round", lineJoin: "round" }} interactive={false} />
        </>
      )}
      {repartidor && siguiente && !restante && (
        <Polyline
          positions={[
            [repartidor.lat, repartidor.lng],
            [siguiente.lat, siguiente.lng],
          ]}
          pathOptions={{ color: COLORES.iris, weight: 3, dashArray: "2 9", lineCap: "round", opacity: 0.8 }}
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
