"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { createContext, useCallback, useContext, useRef, useState } from "react";

import type { TipoNotificacion } from "@/lib/tipos";

import { tipoAviso } from "./tipos-aviso";

export interface AvisoFlotante {
  titulo: string;
  texto?: string;
  href?: string;
  /** Ícono y color del aviso (el mismo de la lista de avisos). */
  tipo?: TipoNotificacion;
  /** Al tocarlo (p. ej. marcarlo como leído). */
  alTocar?: () => void;
}

interface ConId extends AvisoFlotante {
  id: number;
}

const Contexto = createContext<(a: AvisoFlotante) => void>(() => undefined);

/** `avisar({ titulo, texto, href })` muestra un aviso flotante que se va solo a los 6 s. */
export function useAvisar() {
  return useContext(Contexto);
}

const DURA_MS = 6_000;

function IconoAviso({ tipo }: { tipo?: TipoNotificacion }) {
  const { Icono, color } = tipoAviso({ tipo: tipo ?? "general" });
  return (
    <span className={`icono-fila relative mt-0.5 size-9 rounded-[11px] ${color}`}>
      <Icono className="size-[18px]" aria-hidden />
    </span>
  );
}

export function AvisosProvider({ children }: { children: React.ReactNode }) {
  const [avisos, setAvisos] = useState<ConId[]>([]);
  const siguiente = useRef(1);

  const quitar = useCallback((id: number) => setAvisos((a) => a.filter((x) => x.id !== id)), []);

  const avisar = useCallback(
    (a: AvisoFlotante) => {
      const id = siguiente.current++;
      // Máximo tres a la vez: el más viejo se va.
      setAvisos((prev) => [...prev.slice(-2), { ...a, id }]);
      window.setTimeout(() => quitar(id), DURA_MS);
    },
    [quitar],
  );

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 top-[calc(4.5rem+env(safe-area-inset-top))] z-[1100] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {avisos.map((a) => (
            <motion.div
              key={a.id}
              layout
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", duration: 0.4, bounce: 0.25 } }}
              exit={{ opacity: 0, x: 80, transition: { duration: 0.15 } }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 80) quitar(a.id);
              }}
              className="aviso-flotante pointer-events-auto relative flex w-full max-w-sm touch-pan-y items-start gap-3 rounded-2xl border border-borde bg-superficie/95 p-3.5 shadow-flota backdrop-blur-md"
              role="status"
            >
              <IconoAviso tipo={a.tipo} />
              <div className="min-w-0 flex-1">
                {a.href ? (
                  <Link
                    href={a.href}
                    onClick={() => {
                      a.alTocar?.();
                      quitar(a.id);
                    }}
                    className="block font-bold after:absolute after:inset-0"
                  >
                    {a.titulo}
                  </Link>
                ) : (
                  <p className="font-bold">{a.titulo}</p>
                )}
                {a.texto && <p className="line-clamp-2 text-sm text-gris">{a.texto}</p>}
              </div>
              <button
                type="button"
                onClick={() => quitar(a.id)}
                aria-label="Cerrar aviso"
                className="relative z-10 -m-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-gris hover:bg-crema hover:text-tinta"
              >
                <X className="size-4" aria-hidden />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Contexto.Provider>
  );
}
