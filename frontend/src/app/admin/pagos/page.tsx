"use client";

import { useState } from "react";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { Pestanas, Titulo, Vacio, EsqueletoFilas } from "@/componentes/ui";
import { formatoDinero, formatoFechaHora } from "@/lib/formato";
import type { Pago } from "@/lib/tipos";

export default function Pagos() {
  const [filtro, setFiltro] = useState<"todos" | "pendiente" | "realizado">("todos");
  const lista = useListaPaginada<Pago>(filtro === "todos" ? "admin/pagos/" : `admin/pagos/?estado=${filtro}`);

  return (
    <>
      <Titulo>Pagos</Titulo>
      <Pestanas
        etiqueta="Mostrar"
        valor={filtro}
        onCambio={setFiltro}
        opciones={[
          { valor: "todos", texto: "Todos" },
          { valor: "pendiente", texto: "Pendientes" },
          { valor: "realizado", texto: "Realizados" },
        ]}
      />
      {lista.cargando ? (
        <EsqueletoFilas />
      ) : lista.items.length === 0 ? (
        <Vacio titulo="No hay pagos con ese filtro" texto="Los pagos se registran cuando un pedido se entrega." />
      ) : (
        <div className="hoja overflow-hidden md:overflow-x-auto" role="region" aria-label="Lista de pagos" tabIndex={0}>
          <table className="tabla md:min-w-[600px]">
            <thead>
              <tr>
                <th scope="col">Folio</th>
                <th scope="col">Repartidor</th>
                <th scope="col">Estado</th>
                <th scope="col">Confirmado</th>
                <th scope="col" className="text-right">
                  Monto
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.items.map((p) => (
                <tr key={p.id}>
                  <td className="tabla-principal num font-bold">{p.folio}</td>
                  <td data-etiqueta="Repartidor">{p.repartidor ?? "—"}</td>
                  <td data-etiqueta="Estado">
                    <span
                      className={`rounded-full px-3 py-1 text-sm font-bold ${
                        p.estado === "realizado" ? "bg-iris/15 text-iris" : "bg-ambar/15 text-ambar"
                      }`}
                    >
                      {p.estado === "realizado" ? "Realizado" : "Pendiente"}
                    </span>
                  </td>
                  <td data-etiqueta="Confirmado" className="text-sm">
                    {formatoFechaHora(p.confirmado_en) || "—"}
                  </td>
                  <td data-etiqueta="Monto" className="num text-lg font-bold md:text-right">
                    {formatoDinero(p.monto)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PieLista lista={lista} />
    </>
  );
}
