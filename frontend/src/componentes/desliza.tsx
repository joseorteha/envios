"use client";

import { ArrowRight, LoaderCircle } from "lucide-react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { esApp, vibrar } from "@/lib/nativo";

const PERILLA = 56;
const MARGEN = 4;

/**
 * "Desliza para …": la acción solo ocurre al llevar la perilla hasta el final,
 * así no se dispara por un toque accidental con el teléfono en la mano.
 * Con teclado: Enter o Espacio sobre la perilla confirman directo.
 */
export function DeslizaParaConfirmar({
  texto,
  onConfirmar,
  cargando = false,
  disabled = false,
}: {
  texto: string;
  onConfirmar: () => void;
  cargando?: boolean;
  disabled?: boolean;
}) {
  const pista = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [limite, setLimite] = useState(0);
  // Relleno con scaleX (solo transform): crece detrás de la perilla.
  const relleno = useTransform(x, (v) => Math.min((v + PERILLA + MARGEN * 2) / (limite + PERILLA + MARGEN * 2 || 1), 1));
  const opacidadTexto = useTransform(x, [0, Math.max(limite * 0.6, 1)], [1, 0]);

  // El recorrido de la perilla depende del ancho de la pista.
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setLimite(Math.max(e.contentRect.width - PERILLA - MARGEN * 2, 0)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function regresar() {
    animate(x, 0, { type: "spring", duration: 0.35, bounce: 0.2 });
  }

  function alSoltar() {
    if (limite && x.get() > limite * 0.85) {
      animate(x, limite, { type: "spring", duration: 0.25, bounce: 0 });
      if (esApp()) vibrar("exito");
      else if ("vibrate" in navigator) navigator.vibrate?.(20);
      onConfirmar();
      window.setTimeout(regresar, 600);
    } else regresar();
  }

  const bloqueado = disabled || cargando;

  return (
    <div
      ref={pista}
      className={`relative h-16 w-full overflow-hidden rounded-[20px] bg-crema select-none ${bloqueado ? "opacity-60" : ""}`}
    >
      <motion.span aria-hidden className="absolute inset-0 origin-left rounded-[20px] bg-iris/20" style={{ scaleX: relleno }} />
      <motion.span
        aria-hidden
        style={{ opacity: opacidadTexto }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center pl-14 font-bold text-tinta"
      >
        {texto}
        <span className="ml-2 inline-flex text-iris">
          <ArrowRight className="size-4 animate-pulse" />
        </span>
      </motion.span>
      <motion.button
        type="button"
        aria-label={texto}
        disabled={bloqueado}
        drag={bloqueado ? false : "x"}
        dragConstraints={{ left: 0, right: limite }}
        dragElastic={0.05}
        dragMomentum={false}
        onDragEnd={alSoltar}
        onClick={(e) => {
          // Solo teclado (detail 0): un toque no confirma, hay que deslizar.
          if (e.detail === 0 && !bloqueado) onConfirmar();
        }}
        style={{ x, width: PERILLA, height: PERILLA, top: MARGEN, left: MARGEN }}
        whileTap={{ scale: 0.96 }}
        className="absolute flex cursor-grab touch-none items-center justify-center rounded-2xl bg-iris text-blanco shadow-[0_4px_14px_rgb(54_39_139/0.35)] active:cursor-grabbing"
      >
        {cargando ? <LoaderCircle className="size-6 animate-spin" /> : <ArrowRight className="size-6" strokeWidth={2.5} />}
      </motion.button>
    </div>
  );
}
