import type { Metadata } from "next";

import { Ilustracion } from "@/componentes/ilustraciones";
import { Marca } from "@/componentes/ui";

export const metadata: Metadata = { title: "Sin conexión" };

/** La guarda el service worker y se muestra cuando no hay red. */
export default function SinConexion() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5">
      <Marca />
      <Ilustracion tipo="sin-senal" />
      <h1 className="rotulo text-[2.75rem]">Sin señal</h1>
      <p className="text-gris">
        Revisa tus datos o el wifi. Tus pedidos siguen guardados; cuando vuelva la señal, recarga la página.
      </p>
      {/* Recarga completa a propósito: sin red, la navegación del cliente fallaría. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="btn btn-primario btn-grande">
        Volver a intentar
      </a>
    </main>
  );
}
