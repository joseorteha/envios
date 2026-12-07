import type { Metadata } from "next";

import { Area } from "@/componentes/area";

export const metadata: Metadata = { title: "Mis pedidos" };

export default function LayoutCliente({ children }: { children: React.ReactNode }) {
  return <Area rol="cliente">{children}</Area>;
}
