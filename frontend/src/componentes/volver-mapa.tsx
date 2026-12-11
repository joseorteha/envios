"use client";

import { ArrowLeft, ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";

/**
 * Botón de regreso que flota sobre el mapa. Regresa en el historial (igual que el gesto de
 * deslizar en iPhone y el botón atrás de Android); si la pantalla se abrió sin historial, va a
 * `destino` sin dejar una entrada nueva.
 */
export function VolverMapa({ destino, etiqueta = "Volver" }: { destino: string; etiqueta?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label={etiqueta}
      onClick={() => (window.history.length > 1 ? router.back() : router.replace(destino))}
      className="btn btn-redondo vidrio boton-barra pointer-events-auto text-tinta"
    >
      <ArrowLeft className="size-5 ios-app:hidden" aria-hidden />
      <ChevronLeft className="hidden size-7 ios-app:block" strokeWidth={2.25} aria-hidden />
    </button>
  );
}
