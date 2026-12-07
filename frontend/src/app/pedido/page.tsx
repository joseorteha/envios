import type { Metadata } from "next";
import { Suspense } from "react";

import { Area } from "@/componentes/area";
import { Cargando } from "@/componentes/ui";

import { DetallePedido } from "./detalle";

export const metadata: Metadata = { title: "Pedido" };

export default function PaginaPedido() {
  return (
    <Area>
      <Suspense fallback={<Cargando />}>
        <DetallePedido />
      </Suspense>
    </Area>
  );
}
