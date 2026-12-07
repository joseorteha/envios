import type { Metadata } from "next";

import { Area } from "@/componentes/area";

export const metadata: Metadata = { title: "Notificaciones" };

export default function LayoutNotificaciones({ children }: { children: React.ReactNode }) {
  return <Area>{children}</Area>;
}
