import type { Metadata } from "next";

import { Area } from "@/componentes/area";

export const metadata: Metadata = { title: "Administración" };

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return <Area rol="administrador">{children}</Area>;
}
