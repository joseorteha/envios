"use client";

import { ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { Boton, ESCALON, PIEZA, PuntoVivo, Titulo, Vacio, EsqueletoFilas } from "@/componentes/ui";
import { api } from "@/lib/api";
import { formatoFechaHora } from "@/lib/formato";
import type { Notificacion } from "@/lib/tipos";

export default function Notificaciones() {
  const lista = useListaPaginada<Notificacion>("notificaciones/", 30_000);
  const [marcando, setMarcando] = useState(false);
  const hayNoLeidas = lista.items.some((n) => !n.leida);

  function marcarLeida(n: Notificacion) {
    if (n.leida) return;
    lista.setItems((items) => items.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
    api(`notificaciones/${n.id}/leer/`, { metodo: "POST" }).catch(() => undefined);
  }

  async function marcarTodas() {
    setMarcando(true);
    try {
      await api("notificaciones/leer-todas/", { metodo: "POST" });
      lista.setItems((items) => items.map((x) => ({ ...x, leida: true })));
    } finally {
      setMarcando(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Titulo
        extra={
          hayNoLeidas && (
            <Boton variante="secundario" tamano="compacto" cargando={marcando} onClick={marcarTodas}>
              Marcar todas como leídas
            </Boton>
          )
        }
      >
        Avisos
      </Titulo>
      {lista.cargando ? (
        <EsqueletoFilas />
      ) : lista.items.length === 0 ? (
        <Vacio titulo="Sin notificaciones" texto="Aquí te avisamos cuando cambie el estado de un pedido o de tu cuenta." />
      ) : (
        <motion.ul variants={ESCALON} initial="oculto" animate="visible" className="hoja divide-y divide-borde overflow-hidden">
          {lista.items.map((n) => {
            const contenido = (
              <>
                <span aria-hidden className="mt-2 flex size-2.5 shrink-0">
                  {!n.leida && <PuntoVivo />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={`break-words ${n.leida ? "text-gris" : "font-bold"}`}>
                    {!n.leida && <span className="sr-only">Sin leer: </span>}
                    {n.mensaje}
                  </span>
                  <span className="num text-xs text-gris-2">{formatoFechaHora(n.creada_en)}</span>
                </span>
                {n.pedido_id && <ChevronRight className="mt-1 size-5 shrink-0 text-gris" aria-hidden />}
              </>
            );
            return (
              <motion.li key={n.id} variants={PIEZA}>
                {n.pedido_id ? (
                  <Link
                    href={`/pedido?id=${n.pedido_id}`}
                    onClick={() => marcarLeida(n)}
                    className="flex gap-4 p-5 transition-colors duration-150 hover:bg-fondo"
                  >
                    {contenido}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => marcarLeida(n)}
                    className="flex w-full cursor-pointer gap-4 p-5 text-left transition-colors duration-150 hover:bg-fondo"
                  >
                    {contenido}
                  </button>
                )}
              </motion.li>
            );
          })}
        </motion.ul>
      )}
      <PieLista lista={lista} />
    </div>
  );
}
