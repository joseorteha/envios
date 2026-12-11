"use client";

import { ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";

import { ActivarAvisos } from "@/componentes/activar-avisos";
import { PieLista, useListaPaginada } from "@/componentes/lista";
import { enlaceAviso, tipoAviso } from "@/componentes/tipos-aviso";
import { ESCALON, EsqueletoFilas, PIEZA, Titulo, Vacio } from "@/componentes/ui";
import { api } from "@/lib/api";
import { avisarCambioAvisos } from "@/lib/eventos";
import { grupoDia, horaAviso } from "@/lib/formato";
import { useAhora } from "@/lib/ganchos";
import type { Notificacion } from "@/lib/tipos";

/** Avisos agrupados por día, en el orden en que llegan (el más nuevo arriba). */
function porDia(avisos: Notificacion[]) {
  const grupos: { dia: string; avisos: Notificacion[] }[] = [];
  for (const n of avisos) {
    const dia = grupoDia(n.creada_en);
    const ultimo = grupos.at(-1);
    if (ultimo?.dia === dia) ultimo.avisos.push(n);
    else grupos.push({ dia, avisos: [n] });
  }
  return grupos;
}

function FilaAviso({ n, ahora }: { n: Notificacion; ahora: number }) {
  const { titulo, Icono, color } = tipoAviso(n);
  const nueva = !n.leida;
  return (
    <motion.li variants={PIEZA} className={`fila-aviso ${nueva ? "fila-aviso-nueva" : ""}`}>
      <Link
        href={enlaceAviso(n)}
        className="flex gap-3.5 px-4 py-3.5 transition-colors duration-150 hover:bg-fondo active:bg-crema"
      >
        <span aria-hidden className={`icono-fila mt-0.5 size-9 rounded-[11px] ${color}`}>
          <Icono className="size-[18px]" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate font-bold">
              {nueva && <span className="sr-only">Nuevo: </span>}
              {titulo}
            </span>
            <span className="num shrink-0 text-xs text-gris-2">{horaAviso(n.creada_en, ahora)}</span>
          </span>
          <span className="line-clamp-3 text-[15px] leading-snug text-gris">{n.mensaje}</span>
        </span>
        <span className="flex w-3 shrink-0 flex-col items-center gap-3 pt-1.5">
          {nueva ? (
            <span aria-hidden className="size-2.5 rounded-full bg-iris" />
          ) : (
            <ChevronRight className="size-4 text-gris-2" aria-hidden />
          )}
        </span>
      </Link>
    </motion.li>
  );
}

export default function Notificaciones() {
  const lista = useListaPaginada<Notificacion>("notificaciones/", 30_000);
  // "hace 5 min" se mantiene al día mientras la pantalla está abierta.
  const ahora = useAhora(30_000);
  const hayNuevas = lista.items.some((n) => !n.leida);

  // Abrir los avisos es verlos: la campana se limpia (como en las apps de mensajes), pero aquí
  // los nuevos siguen resaltados hasta la siguiente recarga.
  useEffect(() => {
    if (!hayNuevas) return;
    const t = window.setTimeout(() => {
      api("notificaciones/leer-todas/", { metodo: "POST" })
        .then(avisarCambioAvisos)
        .catch(() => undefined);
    }, 800);
    return () => window.clearTimeout(t);
  }, [hayNuevas]);

  return (
    <div className="mx-auto max-w-3xl">
      <Titulo texto="Lo que pasa con tus pedidos y tu cuenta.">Avisos</Titulo>
      <ActivarAvisos className="mb-6" texto="Para que también te lleguen a la barra del teléfono." />
      {lista.cargando ? (
        <EsqueletoFilas />
      ) : lista.items.length === 0 ? (
        <Vacio
          titulo="Sin avisos por ahora"
          texto="Aquí te contamos cuando acepten tu pedido, vaya en camino o llegue una solicitud nueva."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {porDia(lista.items).map(({ dia, avisos }) => (
            <section key={dia} aria-label={dia} className="flex flex-col gap-2">
              <h2 className="seccion-titulo">{dia}</h2>
              <motion.ul variants={ESCALON} initial="oculto" animate="visible" className="lista hoja">
                {avisos.map((n) => (
                  <FilaAviso key={n.id} n={n} ahora={ahora} />
                ))}
              </motion.ul>
            </section>
          ))}
        </div>
      )}
      <PieLista lista={lista} />
    </div>
  );
}
