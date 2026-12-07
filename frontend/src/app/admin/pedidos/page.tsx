"use client";

import Link from "next/link";
import { useState } from "react";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { EstadoBadge, Titulo, Vacio, EsqueletoFilas } from "@/componentes/ui";
import { ESTADOS } from "@/lib/estados";
import { formatoDinero, formatoFechaHora } from "@/lib/formato";
import type { EstadoPedido, Pedido } from "@/lib/tipos";

type Filtro = "activos" | "todos" | EstadoPedido;

export default function PedidosAdmin() {
  const [filtro, setFiltro] = useState<Filtro>("activos");
  const ruta =
    filtro === "activos" ? "pedidos/?activos=true" : filtro === "todos" ? "pedidos/" : `pedidos/?estado=${filtro}`;
  const lista = useListaPaginada<Pedido>(ruta, 30_000);

  return (
    <>
      <Titulo>Pedidos</Titulo>
      <div className="mb-5 flex max-w-xs flex-col gap-2">
        <label htmlFor="filtro-estado">Mostrar</label>
        <select id="filtro-estado" value={filtro} onChange={(e) => setFiltro(e.target.value as Filtro)}>
          <option value="activos">Sin terminar</option>
          <option value="todos">Todos</option>
          {(Object.keys(ESTADOS) as EstadoPedido[]).map((e) => (
            <option key={e} value={e}>
              {ESTADOS[e].texto}
            </option>
          ))}
        </select>
      </div>
      {lista.cargando ? (
        <EsqueletoFilas />
      ) : lista.items.length === 0 ? (
        <Vacio titulo="No hay pedidos con ese filtro" texto="Prueba con otro estado." />
      ) : (
        <div className="hoja overflow-hidden md:overflow-x-auto" role="region" aria-label="Lista de pedidos" tabIndex={0}>
          <table className="tabla md:min-w-[760px]">
            <thead>
              <tr>
                <th scope="col">Folio</th>
                <th scope="col">Estado</th>
                <th scope="col">Cliente</th>
                <th scope="col">Repartidor</th>
                <th scope="col">Registrado</th>
                <th scope="col" className="text-right">
                  Tarifa
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.items.map((p) => (
                <tr key={p.id}>
                  <td className="tabla-principal">
                    <Link href={`/pedido?id=${p.id}`} className="num enlace">
                      {p.folio}
                    </Link>
                  </td>
                  <td data-etiqueta="Estado">
                    <EstadoBadge estado={p.estado} />
                  </td>
                  <td data-etiqueta="Cliente">{p.cliente.nombre_completo}</td>
                  <td data-etiqueta="Repartidor">{p.repartidor?.nombre_completo ?? "—"}</td>
                  <td data-etiqueta="Registrado" className="text-sm">
                    {formatoFechaHora(p.creado_en)}
                  </td>
                  <td data-etiqueta="Tarifa" className="num font-bold md:text-right">
                    {formatoDinero(p.costo)}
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
