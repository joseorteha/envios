"use client";

import { useEffect, useState } from "react";

import { distanciaM } from "./geo";
import type { Punto } from "./tipos";

/*
  Rutas con OSRM (Open Source Routing Machine), un motor de rutas gratuito que calcula
  caminos por las calles reales de OpenStreetMap. Se usa su servidor público
  (routing.openstreetmap.de) para dibujar el recorrido, medirlo por calles y estimar el
  tiempo de llegada. Si no responde, la app sigue con la línea recta como respaldo.
*/

export type Trazo = [number, number][];

/** Ruta por calles con lo que estima el servicio para recorrerla en carro. */
interface RutaCalles {
  trazo: Trazo;
  /** Segundos. */
  duracion: number;
  /** Metros. */
  distancia: number;
}

const memoria = new Map<string, Promise<RutaCalles | null>>();

/** El servidor público de OSRM es compartido: a lo más dos peticiones a la vez desde la app. */
const A_LA_VEZ = 2;
let enCurso = 0;
const fila: (() => void)[] = [];

function enTurno<T>(tarea: () => Promise<T>): Promise<T> {
  return new Promise<T>((listo, falla) => {
    const correr = () => {
      enCurso++;
      tarea()
        .then(listo, falla)
        .finally(() => {
          enCurso--;
          fila.shift()?.();
        });
    };
    if (enCurso < A_LA_VEZ) correr();
    else fila.push(correr);
  });
}

function pedirRuta(a: Punto, b: Punto): Promise<RutaCalles | null> {
  const clave = `${a.lat.toFixed(5)},${a.lng.toFixed(5)};${b.lat.toFixed(5)},${b.lng.toFixed(5)}`;
  let p = memoria.get(clave);
  if (!p) {
    const url = `https://routing.openstreetmap.de/routed-car/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
    p = enTurno(() => fetch(url, { signal: AbortSignal.timeout(10_000) }))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const ruta = d?.routes?.[0];
        const coords: [number, number][] | undefined = ruta?.geometry?.coordinates;
        if (!coords?.length) return null;
        return {
          trazo: coords.map(([lng, lat]) => [lat, lng] as [number, number]),
          duracion: Number(ruta.duration) || 0,
          distancia: Number(ruta.distance) || 0,
        };
      })
      .catch(() => null);
    memoria.set(clave, p);
    // Si falló, que se pueda intentar de nuevo más tarde.
    p.then((t) => !t && memoria.delete(clave));
  }
  return p;
}

function useRuta(a: Punto | null, b: Punto | null, activa: boolean): RutaCalles | null {
  // Se guarda junto con su clave para no mostrar la ruta de otros puntos mientras llega la nueva.
  const [ruta, setRuta] = useState<{ clave: string; ruta: RutaCalles | null } | null>(null);
  const clave = a && b ? `${a.lat},${a.lng};${b.lat},${b.lng}` : "";
  useEffect(() => {
    if (!activa || !a || !b) return;
    let vigente = true;
    pedirRuta(a, b).then((r) => vigente && setRuta({ clave, ruta: r }));
    return () => {
      vigente = false;
    };
    // a y b se comparan por su clave de coordenadas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, activa]);
  return activa && ruta?.clave === clave ? ruta.ruta : null;
}

/** Devuelve el trazo por calles, o null mientras carga o si no se pudo obtener. */
export function useRutaCalles(a: Punto | null, b: Punto | null, activa = true): Trazo | null {
  return useRuta(a, b, activa)?.trazo ?? null;
}

/**
 * Cuánto mide el recorrido de A a B por calles y cuánto tarda, según OSRM; null mientras
 * carga o si no se pudo obtener. Comparte la petición con el mapa del mismo pedido.
 */
export function useDistanciaCalles(
  a: Punto | null,
  b: Punto | null,
  activa = true,
): { metros: number; minutos: number | null } | null {
  const ruta = useRuta(a, b, activa);
  if (!ruta) return null;
  return { metros: ruta.distancia, minutos: ruta.duracion > 0 ? ruta.duracion / 60 : null };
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

function largo(trazo: Trazo): number {
  let m = 0;
  for (let i = 1; i < trazo.length; i++) {
    m += distanciaM({ lat: trazo[i - 1][0], lng: trazo[i - 1][1] }, { lat: trazo[i][0], lng: trazo[i][1] });
  }
  return m;
}

interface Restante {
  trazo: Trazo;
  /** Metros por calles hasta la parada. */
  metros: number;
  /** Minutos estimados, al ritmo que el servicio de rutas calcula para ese camino. */
  minutos: number | null;
}

/**
 * Lo que le falta al repartidor, como en las apps de viaje: la ruta por calles desde
 * donde va hasta su siguiente parada. Se pide una vez y solo se vuelve a pedir si se
 * desvía (toma otra calle) o cambia la parada; mientras tanto se recorta el tramo ya pasado.
 */
function useRestante(desde: Punto | null, hacia: Punto | null): Restante | null {
  const [ancla, setAncla] = useState<{ desde: Punto; hacia: Punto } | null>(null);
  const ruta = useRuta(ancla?.desde ?? null, ancla?.hacia ?? null, !!ancla);
  const trazo = ruta?.trazo ?? null;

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

  if (!desde || !hacia || !ruta || !trazo) return null;
  const { indice } = masCercano(desde, trazo);
  const falta: Trazo = [[desde.lat, desde.lng], ...trazo.slice(indice + 1)];
  const metros = largo(falta);
  // El tiempo del tramo que falta, a la velocidad promedio de toda la ruta.
  const minutos = ruta.distancia > 0 ? (ruta.duracion * Math.min(metros / ruta.distancia, 1)) / 60 : null;
  return { trazo: falta, metros, minutos };
}

/** El trazo de lo que le falta al repartidor (para el mapa). */
export function useRutaRestante(desde: Punto | null, hacia: Punto | null): Trazo | null {
  return useRestante(desde, hacia)?.trazo ?? null;
}

/**
 * Cuánto le falta al repartidor para su siguiente parada: metros por calles y minutos
 * estimados. Usa la misma ruta que dibuja el mapa (no hace otra petición).
 */
export function useLlegada(desde: Punto | null, hacia: Punto | null): { metros: number; minutos: number | null } | null {
  const r = useRestante(desde, hacia);
  return r ? { metros: r.metros, minutos: r.minutos } : null;
}
