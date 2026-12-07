"use client";

import { useState } from "react";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { GrillaPedidos, TarjetaPedido } from "@/componentes/pedido";
import { Pestanas, Titulo, Vacio, EsqueletoTarjetas } from "@/componentes/ui";
import type { Pedido } from "@/lib/tipos";

export default function MisEntregas() {
  const [vista, setVista] = useState<"activos" | "finalizados">("activos");
  const lista = useListaPaginada<Pedido>(`pedidos/?${vista}=true`, vista === "activos" ? 20_000 : null);

  return (
    <>
      <Titulo>Mis entregas</Titulo>
      <Pestanas
        etiqueta="Mostrar"
        valor={vista}
        onCambio={setVista}
        opciones={[
          { valor: "activos", texto: "En curso" },
          { valor: "finalizados", texto: "Historial" },
        ]}
      />
      {lista.cargando ? (
        <EsqueletoTarjetas />
      ) : lista.items.length === 0 ? (
        vista === "activos" ? (
          <Vacio
            titulo="Sin entregas en curso"
            texto="Acepta una solicitud disponible para empezar."
            accion={{ href: "/repartidor", texto: "Ver disponibles" }}
          />
        ) : (
          <Vacio titulo="Aún no hay historial" texto="Aquí verás tus entregas terminadas." />
        )
      ) : (
        <GrillaPedidos
          key={vista}
          items={lista.items}
          render={(p) => <TarjetaPedido pedido={p} href={`/pedido?id=${p.id}`} />}
        />
      )}
      <PieLista lista={lista} />
    </>
  );
}
