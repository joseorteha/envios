import type { Configuracion, Punto } from "./tipos";

/** Distancia en metros (fórmula de haversine), igual que backend/apps/catalogos/geo.py. */
export function distanciaM(a: Punto, b: Punto): number {
  const R = 6_371_000;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function centroZona(c: Configuracion): Punto {
  return { lat: Number(c.zona_centro_lat), lng: Number(c.zona_centro_lng) };
}

/** Revisión previa en el navegador; el servidor vuelve a validar al registrar. */
export function dentroDeZona(c: Configuracion, p: Punto): boolean {
  return distanciaM(centroZona(c), p) <= c.zona_radio_m;
}

export function redondear6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

export function enlaceGoogleMaps(p: Punto): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}

export function enlaceWaze(p: Punto): string {
  return `https://waze.com/ul?ll=${p.lat},${p.lng}&navigate=yes`;
}

export interface Sugerencia {
  direccion: string;
  zona: string;
}

/**
 * Sugiere calle y barrio para un punto con Nominatim (OpenStreetMap).
 * Política de uso: máximo 1 consulta por segundo; quien llama debe esperar a que el pin se quede quieto.
 */
export async function sugerirDireccion(p: Punto, signal?: AbortSignal): Promise<Sugerencia | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.search = new URLSearchParams({
    format: "jsonv2",
    lat: String(p.lat),
    lon: String(p.lng),
    zoom: "18",
    addressdetails: "1",
    "accept-language": "es",
  }).toString();
  try {
    const r = await fetch(url, { signal });
    if (!r.ok) return null;
    const d = (await r.json()) as { address?: Record<string, string> };
    const a = d.address ?? {};
    const calle = [a.road ?? a.pedestrian ?? a.footway ?? "", a.house_number ?? ""].join(" ").trim();
    const zona = a.neighbourhood ?? a.suburb ?? a.quarter ?? a.hamlet ?? "";
    return { direccion: calle, zona };
  } catch {
    return null;
  }
}
