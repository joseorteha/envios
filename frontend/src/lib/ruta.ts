"use client";

import { useEffect, useState } from "react";

import type { Punto } from "./tipos";

/*
  Ruta por las calles entre dos puntos, con el servicio de rutas de OpenStreetMap
  (routing.openstreetmap.de, OSRM). Solo se pide para pedidos con dirección exacta;
  si el servicio no responde se dibuja la línea punteada directa como respaldo.
*/

export type Trazo = [number, number][];

const memoria = new Map<string, Promise<Trazo | null>>();

function pedirRuta(a: Punto, b: Punto): Promise<Trazo | null> {
  const clave = `${a.lat.toFixed(5)},${a.lng.toFixed(5)};${b.lat.toFixed(5)},${b.lng.toFixed(5)}`;
  let p = memoria.get(clave);
  if (!p) {
    const url = `https://routing.openstreetmap.de/routed-car/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
    p = fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const coords: [number, number][] | undefined = d?.routes?.[0]?.geometry?.coordinates;
        return coords?.length ? coords.map(([lng, lat]) => [lat, lng] as [number, number]) : null;
      })
      .catch(() => null);
    memoria.set(clave, p);
    // Si falló, que se pueda intentar de nuevo más tarde.
    p.then((t) => !t && memoria.delete(clave));
  }
  return p;
}

/** Devuelve el trazo por calles, o null mientras carga o si no se pudo obtener. */
export function useRutaCalles(a: Punto | null, b: Punto | null, activa = true) {
  const [trazo, setTrazo] = useState<Trazo | null>(null);
  const clave = a && b ? `${a.lat},${a.lng};${b.lat},${b.lng}` : "";
  useEffect(() => {
    if (!activa || !a || !b) return;
    let vigente = true;
    pedirRuta(a, b).then((t) => vigente && setTrazo(t));
    return () => {
      vigente = false;
    };
    // a y b se comparan por su clave de coordenadas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, activa]);
  return activa ? trazo : null;
}
