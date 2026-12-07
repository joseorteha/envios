"use client";

// Leaflet usa `window`: los mapas se cargan solo en el navegador.
import dynamic from "next/dynamic";

function Reservado({ alto }: { alto: number | string }) {
  return (
    <div
      className="flex min-h-60 items-center justify-center gap-3 rounded-[var(--radius-tarjeta)] bg-superficie text-gris"
      style={{ height: alto }}
    >
      <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-iris" />
      Cargando mapa…
    </div>
  );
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
