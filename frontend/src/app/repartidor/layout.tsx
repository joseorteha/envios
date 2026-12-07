import type { Metadata } from "next";

import { Area } from "@/componentes/area";

export const metadata: Metadata = { title: "Repartidor" };

export default function LayoutRepartidor({ children }: { children: React.ReactNode }) {
  return <Area rol="repartidor">{children}</Area>;
}
