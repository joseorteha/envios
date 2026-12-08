"use client";

import { useEffect, useState } from "react";

import { distanciaM } from "./geo";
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
  // Se guarda junto con su clave para no mostrar la ruta de otros puntos mientras llega la nueva.
  const [ruta, setRuta] = useState<{ clave: string; trazo: Trazo | null } | null>(null);
  const clave = a && b ? `${a.lat},${a.lng};${b.lat},${b.lng}` : "";
  useEffect(() => {
    if (!activa || !a || !b) return;
    let vigente = true;
    pedirRuta(a, b).then((trazo) => vigente && setRuta({ clave, trazo }));
    return () => {
      vigente = false;
    };
    // a y b se comparan por su clave de coordenadas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, activa]);
  return activa && ruta?.clave === clave ? ruta.trazo : null;
}

/** Si el repartidor queda más lejos que esto de la ruta que se le dibujó, se recalcula. */
const DESVIO_M = 40;

function masCercano(p: Punto, trazo: Trazo): { indice: number; distancia: number } {
  let indice = 0;
  let distancia = Infinity;
  trazo.forEach(([lat, lng], i) => {
    const d = distanciaM(p, { lat, lng });
    if (d < distancia) {
      distancia = d;
      indice = i;
    }
  });
  return { indice, distancia };
}

/**
 * Lo que le falta al repartidor, como en las apps de viaje: la ruta por calles desde
 * donde va hasta su siguiente parada. Se pide una vez y solo se vuelve a pedir si se
 * desvía (toma otra calle) o cambia la parada; mientras tanto se recorta el tramo ya pasado.
 */
export function useRutaRestante(desde: Punto | null, hacia: Punto | null): Trazo | null {
  const [ancla, setAncla] = useState<{ desde: Punto; hacia: Punto } | null>(null);
  const trazo = useRutaCalles(ancla?.desde ?? null, ancla?.hacia ?? null, !!ancla);

  if (desde && hacia) {
    const otraParada = !ancla || ancla.hacia.lat !== hacia.lat || ancla.hacia.lng !== hacia.lng;
    // Se compara también con el punto de la última petición para no pedir otra
    // mientras llega la ruta nueva.
    const desviado =
      !!ancla &&
      !!trazo &&
      masCercano(desde, trazo).distancia > DESVIO_M &&
      distanciaM(desde, ancla.desde) > DESVIO_M;
    // Ajuste de estado durante el render (patrón documentado de React): sin efecto extra.
    if (otraParada || desviado) setAncla({ desde, hacia });
  } else if (ancla) {
    setAncla(null);
  }

  if (!desde || !hacia || !trazo) return null;
  const { indice } = masCercano(desde, trazo);
  return [[desde.lat, desde.lng], ...trazo.slice(indice + 1)];
}
