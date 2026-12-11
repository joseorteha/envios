import {
  BadgeCheck,
  Ban,
  Bell,
  CircleCheckBig,
  Handshake,
  type LucideIcon,
  MessageCircleQuestion,
  Navigation,
  PackagePlus,
  RotateCcw,
  Truck,
  UserPlus,
} from "lucide-react";

import type { Notificacion, TipoNotificacion } from "@/lib/tipos";

/** Cómo se ve cada tipo de aviso: título, ícono y color del cuadro (como las apps de entregas). */
export const TIPO_AVISO: Record<TipoNotificacion, { titulo: string; Icono: LucideIcon; color: string }> = {
  general: { titulo: "Aviso", Icono: Bell, color: "bg-tinta" },
  nueva_solicitud: { titulo: "Nueva solicitud", Icono: PackagePlus, color: "bg-iris" },
  aceptado: { titulo: "Pedido aceptado", Icono: Handshake, color: "bg-iris" },
  recoleccion: { titulo: "Va por tu paquete", Icono: Navigation, color: "bg-coral" },
  en_camino: { titulo: "En camino", Icono: Truck, color: "bg-coral" },
  entregado: { titulo: "Entregado", Icono: CircleCheckBig, color: "bg-exito" },
  cancelado: { titulo: "Pedido cancelado", Icono: Ban, color: "bg-alto" },
  soltado: { titulo: "Buscando otro repartidor", Icono: RotateCcw, color: "bg-ambar" },
  cuenta: { titulo: "Tu cuenta", Icono: BadgeCheck, color: "bg-tinta" },
  nuevo_repartidor: { titulo: "Repartidor por aprobar", Icono: UserPlus, color: "bg-iris" },
  consulta: { titulo: "Consulta de un usuario", Icono: MessageCircleQuestion, color: "bg-ambar" },
};

export function tipoAviso(n: Pick<Notificacion, "tipo">) {
  return TIPO_AVISO[n.tipo] ?? TIPO_AVISO.general;
}

/**
 * A dónde lleva tocar un aviso. Una solicitud nueva todavía no es del repartidor (no puede abrir
 * su detalle): lo lleva a Disponibles con esa solicitud resaltada.
 */
export function enlaceAviso(n: Pick<Notificacion, "tipo" | "pedido_id">): string {
  if (n.tipo === "nueva_solicitud") return n.pedido_id ? `/repartidor?pedido=${n.pedido_id}` : "/repartidor";
  if (n.tipo === "nuevo_repartidor") return "/admin/usuarios";
  if (n.pedido_id) return `/pedido?id=${n.pedido_id}`;
  return "/notificaciones";
}
