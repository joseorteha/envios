"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { Aviso, Boton, Campo, Cargando, Contador, ESCALON, PIEZA, SALIDA, Titulo } from "@/componentes/ui";
import { ESTADOS, RECORRIDO } from "@/lib/estados";
import { formatoDinero } from "@/lib/formato";
import { useConsulta } from "@/lib/ganchos";
import type { EstadoPedido, Resumen } from "@/lib/tipos";

const pagos = (n: number) => (n === 1 ? "1 pago" : `${n} pagos`);

/**
 * Color de cada estado en la barra (mismo criterio que las fichas de estado), con pasos propios
 * para el modo oscuro. Cancelado lleva rayas para no depender solo de rojo contra verde.
 */
const BARRA: Record<EstadoPedido, string> = {
  pendiente: "bg-[#8a96a0] oscuro:bg-[#a3a9c9]",
  aceptado: "bg-[#164d82] oscuro:bg-[#3f86e8]",
  en_recoleccion: "bg-[#c58a00]",
  en_camino: "bg-[#5a3a78] oscuro:bg-[#a47fe0]",
  entregado: "bg-[#21603d] oscuro:bg-[#1f9e7e]",
  cancelado:
    "bg-[#9b283b] oscuro:bg-[#e86f83] bg-[repeating-linear-gradient(135deg,transparent_0_3px,color-mix(in_srgb,var(--color-superficie)_45%,transparent)_3px_5px)]",
};

function Cifra({
  titulo,
  valor,
  dinero = false,
  nota,
}: {
  titulo: string;
  valor: number | string;
  dinero?: boolean;
  nota?: React.ReactNode;
}) {
  return (
    <motion.div variants={PIEZA} className="hoja flex flex-col gap-1 p-5">
      <p className="text-sm text-gris">{titulo}</p>
      <Contador
        valor={Number(valor)}
        formato={dinero ? formatoDinero : undefined}
        className="num text-3xl font-bold sm:text-4xl"
      />
      {nota && <p className="text-sm text-gris">{nota}</p>}
    </motion.div>
  );
}

export default function PanelResumen() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [filtro, setFiltro] = useState("");
  const r = useConsulta<Resumen>(`admin/reportes/resumen/${filtro}`, 30_000);

  function aplicar(e: React.FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (desde) q.set("desde", desde);
    if (hasta) q.set("hasta", hasta);
    setFiltro(q.size ? `?${q}` : "");
  }

  const d = r.datos;
  const estados: EstadoPedido[] = [...RECORRIDO, "cancelado"];
  const totalEstados = d ? estados.reduce((t, e) => t + (d.por_estado[e] ?? 0), 0) : 0;

  return (
    <>
      <Titulo>Resumen</Titulo>
      <form onSubmit={aplicar} className="mb-6 flex flex-wrap items-end gap-3">
        <Campo etiqueta="Desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="w-[calc(50%-0.375rem)] sm:w-44" />
        <Campo etiqueta="Hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className="w-[calc(50%-0.375rem)] sm:w-44" />
        <Boton type="submit" variante="secundario" className="min-h-[52px]">
          Aplicar periodo
        </Boton>
        {filtro && (
          <Boton
            variante="quieto"
            className="min-h-[52px]"
            onClick={() => {
              setDesde("");
              setHasta("");
              setFiltro("");
            }}
          >
            Quitar filtro
          </Boton>
        )}
      </form>
      {r.cargando ? (
        <Cargando />
      ) : !d ? (
        <Aviso tipo="error">{r.error?.message}</Aviso>
      ) : (
        <div className="flex flex-col gap-4">
          {d.usuarios.repartidores_pendientes > 0 && (
            <Aviso tipo="espera">
              {d.usuarios.repartidores_pendientes === 1
                ? "Hay 1 repartidor esperando aprobación."
                : `Hay ${d.usuarios.repartidores_pendientes} repartidores esperando aprobación.`}{" "}
              <Link href="/admin/usuarios" className="enlace">
                Revisar
              </Link>
            </Aviso>
          )}
          <motion.div variants={ESCALON} initial="oculto" animate="visible" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Cifra titulo="Solicitudes" valor={d.total_solicitudes} />
            <Cifra titulo="Sin terminar" valor={d.pendientes_de_entrega} />
            <Cifra titulo="Cobrado" valor={d.pagos.monto_realizado} dinero nota={pagos(d.pagos.realizados)} />
            <Cifra titulo="Por cobrar" valor={d.pagos.monto_pendiente} dinero nota={pagos(d.pagos.pendientes)} />
          </motion.div>

          <section className="hoja flex flex-col gap-5 p-5 sm:p-6" aria-labelledby="t-estados">
            <h2 id="t-estados" className="text-lg font-extrabold">
              Pedidos por estado
            </h2>
            {totalEstados > 0 && (
              <motion.div
                aria-hidden
                className="flex h-3 origin-left gap-0.5 overflow-hidden rounded-full"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, ease: SALIDA }}
              >
                {estados.map((e) =>
                  d.por_estado[e] ? <span key={e} className={BARRA[e]} style={{ flexGrow: d.por_estado[e] }} /> : null,
                )}
              </motion.div>
            )}
            <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {estados.map((e) => {
                const { Icono, texto } = ESTADOS[e];
                return (
                  <li key={e} className="flex items-center justify-between gap-2 border-b border-borde pb-3">
                    <span className="flex min-w-0 items-center gap-2 font-semibold">
                      <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${BARRA[e]}`} />
                      <Icono className="hidden size-4 shrink-0 text-gris sm:block" aria-hidden />
                      <span className="leading-tight">{texto}</span>
                    </span>
                    <span className="num text-lg font-bold">{d.por_estado[e] ?? 0}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="hoja overflow-hidden" aria-labelledby="t-repartidor">
            <h2 id="t-repartidor" className="px-5 pt-5 text-lg font-extrabold sm:px-6 sm:pt-6">
              Por repartidor
            </h2>
            {d.por_repartidor.length === 0 ? (
              <p className="px-5 pt-2 pb-6 text-gris sm:px-6">Todavía no hay pedidos asignados en este periodo.</p>
            ) : (
              <div className="mt-2 md:overflow-x-auto">
                <table className="tabla">
                  <thead>
                    <tr>
                      <th scope="col">Repartidor</th>
                      <th scope="col" className="text-right">
                        Asignados
                      </th>
                      <th scope="col" className="text-right">
                        Entregados
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.por_repartidor.map((f) => (
                      <tr key={f.id}>
                        <td className="tabla-principal font-bold">{f.nombre}</td>
                        <td data-etiqueta="Asignados" className="num md:text-right">
                          {f.asignados}
                        </td>
                        <td data-etiqueta="Entregados" className="num md:text-right">
                          {f.entregados}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <motion.div variants={ESCALON} initial="oculto" animate="visible" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Cifra titulo="Clientes" valor={d.usuarios.clientes} />
            <Cifra titulo="Repartidores activos" valor={d.usuarios.repartidores_activos} />
            <Cifra titulo="Repartidores por aprobar" valor={d.usuarios.repartidores_pendientes} />
          </motion.div>
        </div>
      )}
    </>
  );
}
