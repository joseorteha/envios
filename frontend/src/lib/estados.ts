import {
  ArrowRight,
  CircleCheck,
  CircleX,
  Clock,
  Handshake,
  PackageSearch,
  type LucideIcon,
} from "lucide-react";

import type { EstadoPedido } from "./tipos";

// docs/diseno/guia-ux-componentes.md §5.2: texto + ícono + color (nunca solo color).
// Colores de la tabla de estados de la guía (pares con contraste AA verificado).
export const ESTADOS: Record<EstadoPedido, { texto: string; Icono: LucideIcon; clase: string }> = {
  pendiente: { texto: "Pendiente", Icono: Clock, clase: "bg-[#eef1f3] text-[#34434b]" },
  aceptado: { texto: "Aceptado", Icono: Handshake, clase: "bg-[#e8f3ff] text-[#164d82]" },
  en_recoleccion: { texto: "En recolección", Icono: PackageSearch, clase: "bg-[#fff0c4] text-[#744600]" },
  en_camino: { texto: "En camino", Icono: ArrowRight, clase: "bg-[#f4ecff] text-[#5a3a78]" },
  entregado: { texto: "Entregado", Icono: CircleCheck, clase: "bg-[#e4f5eb] text-[#21603d]" },
  cancelado: { texto: "Cancelado", Icono: CircleX, clase: "bg-[#fdecef] text-[#9b283b]" },
};

/** Orden del recorrido normal (la cancelación queda fuera). */
export const RECORRIDO: EstadoPedido[] = ["pendiente", "aceptado", "en_recoleccion", "en_camino", "entregado"];

export const FINALES: EstadoPedido[] = ["entregado", "cancelado"];

export const CON_SEGUIMIENTO: EstadoPedido[] = ["en_recoleccion", "en_camino"];

export const TIPOS = { envio: "Envío", recoleccion: "Recolección" } as const;

/**
 * Titular grande del pedido. La parte entre asteriscos va en iris.
 * Cambia según quién lo lee: al cliente se le habla de "tu" paquete.
 */
export function titular(estado: EstadoPedido, rol: "cliente" | "repartidor" | "administrador"): string {
  if (rol === "cliente") {
    return {
      pendiente: "Buscando *repartidor*",
      aceptado: "Un repartidor *lo tomó*",
      en_recoleccion: "Va a *recoger* tu paquete",
      en_camino: "Va *en camino* a tu entrega",
      entregado: "*Entregado*",
      cancelado: "Pedido *cancelado*",
    }[estado];
  }
  if (rol === "repartidor") {
    return {
      pendiente: "Sin *repartidor*",
      aceptado: "Ve a *recoger*",
      en_recoleccion: "*Recoge* el paquete",
      en_camino: "Llévalo a *la entrega*",
      entregado: "*Entregado*",
      cancelado: "Pedido *cancelado*",
    }[estado];
  }
  return {
    pendiente: "Esperando *repartidor*",
    aceptado: "Aceptado, *por recoger*",
    en_recoleccion: "Yendo a *recoger*",
    en_camino: "Va *en camino*",
    entregado: "*Entregado*",
    cancelado: "Pedido *cancelado*",
  }[estado];
}
