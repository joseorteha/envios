import type { Metadata } from "next";

import { Area } from "@/componentes/area";

export const metadata: Metadata = { title: "Mi perfil" };

export default function LayoutPerfil({ children }: { children: React.ReactNode }) {
  return <Area>{children}</Area>;
}
