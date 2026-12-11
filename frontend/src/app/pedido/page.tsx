import type { Metadata } from "next";
import { Suspense } from "react";

import { Area } from "@/componentes/area";

import { DetallePedido } from "./detalle";
import { EsqueletoPedido } from "./esqueleto";

export const metadata: Metadata = { title: "Pedido" };

export default function PaginaPedido() {
  return (
    <Area>
      <Suspense fallback={<EsqueletoPedido />}>
        <DetallePedido />
      </Suspense>
    </Area>
  );
}
