"use client";

import { Hueso } from "@/componentes/ui";
import { VolverMapa } from "@/componentes/volver-mapa";
import { INICIO_POR_ROL, useSesion } from "@/lib/sesion";

/**
 * Mientras llega el pedido se ve ya la forma de la pantalla (mapa y hoja), no una página en
 * blanco: al llegar los datos solo se rellenan.
 */
export function EsqueletoPedido() {
  const { usuario } = useSesion();
  return (
    <div
      role="status"
      className="-mx-4 -mt-6 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-6"
    >
      <span className="sr-only">Cargando el pedido…</span>
      <div className="mapa-reservado relative h-[78dvh] min-h-96 lg:sticky lg:top-[88px] lg:h-[calc(100dvh-112px)] lg:rounded-[var(--radius-tarjeta)]">
        <div className="mapa-controles pointer-events-none absolute inset-x-0 top-0 z-10 flex p-3">
          <VolverMapa destino={INICIO_POR_ROL[usuario?.rol ?? "cliente"]} />
        </div>
      </div>
      <div className="hoja-pedido relative z-10 -mt-[calc(32dvh+28px)] flex flex-col gap-5 rounded-t-[var(--radius-hoja)] bg-superficie px-5 pt-1 pb-12 lg:mt-0 lg:rounded-[var(--radius-tarjeta)] lg:px-8 lg:pt-8">
        <span aria-hidden className="mx-auto mt-3.5 mb-1 h-1 w-10 rounded-full bg-gris-2 lg:hidden" />
        <div className="flex justify-between gap-3">
          <Hueso className="h-4 w-32" />
          <Hueso className="h-4 w-24" />
        </div>
        <Hueso className="h-10 w-3/4" />
        <Hueso className="h-2.5 w-full rounded-full" />
        <div className="flex gap-3 border-t border-borde pt-5">
          <div className="flex flex-col items-center gap-1 pt-1">
            <Hueso className="size-3.5 rounded-full" />
            <Hueso className="h-10 w-0.5" />
            <Hueso className="size-3.5 rounded-full" />
          </div>
          <div className="flex flex-1 flex-col gap-2.5">
            <Hueso className="h-5 w-2/3" />
            <Hueso className="h-4 w-1/3" />
            <Hueso className="mt-3 h-5 w-3/5" />
            <Hueso className="h-4 w-1/4" />
          </div>
        </div>
      </div>
    </div>
  );
}
