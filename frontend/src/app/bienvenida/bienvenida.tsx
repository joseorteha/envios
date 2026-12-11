"use client";

import { motion } from "motion/react";
import Link from "next/link";

import { RedirigirConSesion } from "@/componentes/redirigir";
import { RutaViva } from "@/componentes/ruta-viva";
import { Marca, PuntoVivo, SALIDA } from "@/componentes/ui";
import { useBarrasOscuras } from "@/lib/nativo";

const entra = (retraso: number) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: SALIDA, delay: retraso },
});

/*
  Pantalla de bienvenida al estilo de las apps nativas (Element X, Uber): fondo de marca a toda
  la pantalla, una imagen que explica el servicio y las acciones abajo, al alcance del pulgar.
*/
export function Bienvenida() {
  useBarrasOscuras();

  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden tema-claro bg-tinta text-blanco">
      <RedirigirConSesion />
      {/* Halo iris detrás de la ilustración. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgb(54_39_139/0.75),transparent_65%)]"
      />

      <header className="relative px-6 pt-[calc(1.25rem+env(safe-area-inset-top))]">
        <Marca negativo />
      </header>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-8 pt-6 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 24, rotate: -2 }}
          animate={{ opacity: 1, y: 0, rotate: -4 }}
          transition={{ duration: 0.6, ease: SALIDA }}
          className="relative w-[min(18rem,72vw,38dvh)]"
        >
          <div className="overflow-hidden rounded-[32px] border-4 border-blanco/10 shadow-[0_30px_80px_rgb(0_0_0/0.45)]">
            <RutaViva className="block h-auto w-full" />
          </div>
          {/* Aviso flotante, como el que llega al cliente. */}
          <motion.p
            {...entra(0.5)}
            className="absolute -bottom-5 -left-6 flex whitespace-nowrap items-center gap-2 rounded-2xl bg-blanco px-4 py-3 text-sm font-bold text-tinta shadow-[0_12px_30px_rgb(0_0_0/0.3)]"
          >
            <PuntoVivo />
            Tu repartidor va en camino
          </motion.p>
        </motion.div>
      </div>

      <div className="relative flex flex-col gap-5 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <motion.div {...entra(0.15)} className="flex flex-col gap-3">
          <h1 className="rotulo text-[clamp(2.25rem,6dvh,2.75rem)] text-blanco">Envíos y recolección en Zongolica</h1>
          <p className="text-lg text-blanco/70">
            Pide, sigue al repartidor en el mapa y paga en efectivo al recibir.
          </p>
        </motion.div>
        <motion.div {...entra(0.25)} className="flex flex-col gap-3">
          <Link href="/entrar"
            replace className="btn btn-marca btn-grande">
            Iniciar sesión
          </Link>
          <Link href="/registro"
            replace className="btn btn-grande vidrio-oscuro bg-blanco/10 text-blanco">
            Crear cuenta
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
