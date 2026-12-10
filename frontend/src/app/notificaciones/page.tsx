"use client";

import { Bell, ChevronRight, Package } from "lucide-react";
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
                {/* Ícono en cuadro de color, como las filas de Ajustes: iris si es nueva, gris si ya se leyó. */}
                <span aria-hidden className={`icono-fila mt-0.5 ${n.leida ? "bg-gris-2" : "bg-iris"}`}>
                  {n.pedido_id ? <Package className="size-[18px]" /> : <Bell className="size-[18px]" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={`break-words ${n.leida ? "text-gris" : "font-bold"}`}>
                    {!n.leida && <span className="sr-only">Sin leer: </span>}
                    {n.mensaje}
                  </span>
                  <span className="num text-xs text-gris-2">{formatoFechaHora(n.creada_en)}</span>
                </span>
                {!n.leida && <PuntoVivo className="mt-2" />}
                {n.pedido_id && <ChevronRight className="mt-1 size-5 shrink-0 text-gris-2" aria-hidden />}
              </>
            );
            return (
              <motion.li key={n.id} variants={PIEZA}>
                {n.pedido_id ? (
                  <Link
                    href={`/pedido?id=${n.pedido_id}`}
                    onClick={() => marcarLeida(n)}
                    className="flex gap-3.5 px-4 py-4 transition-colors duration-150 hover:bg-fondo active:bg-crema"
                  >
                    {contenido}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => marcarLeida(n)}
                    className="flex w-full cursor-pointer gap-3.5 px-4 py-4 text-left transition-colors duration-150 hover:bg-fondo active:bg-crema"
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
