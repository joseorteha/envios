"use client";

// Leaflet usa `window`: los mapas se cargan solo en el navegador.
import dynamic from "next/dynamic";

/** Lugar del mapa mientras baja su código: el mismo tono del mapa, sin pantalla blanca. */
function Reservado({ alto }: { alto: number | string }) {
  return (
    <div role="status" className="mapa-reservado min-h-60 rounded-[inherit]" style={{ height: alto }}>
      <span className="sr-only">Cargando mapa…</span>
    </div>
  );
}

/**
 * Baja el código de los mapas antes de necesitarlo (al abrir la app): así el detalle del pedido
 * y el formulario de envío no esperan a Leaflet al abrirse.
 */
export function precargarMapas() {
  void import("./mapa-pedido");
  void import("./selector-punto");
}

export const SelectorPunto = dynamic(() => import("./selector-punto"), {
  ssr: false,
  loading: () => <Reservado alto="min(52vh, 440px)" />,
});

export const MapaPedido = dynamic(() => import("./mapa-pedido"), {
  ssr: false,
  loading: () => <Reservado alto="100%" />,
});

export const MapaDisponibles = dynamic(() => import("./mapa-disponibles"), {
  ssr: false,
  loading: () => <Reservado alto="min(62vh, 520px)" />,
});

export const MapaZona = dynamic(() => import("./mapa-zona"), {
  ssr: false,
  loading: () => <Reservado alto="min(60vh, 460px)" />,
});
