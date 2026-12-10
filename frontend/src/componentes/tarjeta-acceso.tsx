import { ChevronLeft } from "lucide-react";
import Link from "next/link";

import { RutaViva } from "./ruta-viva";
import { Aparecer, Marca } from "./ui";

/**
 * Marco de las pantallas de acceso (entrar, registro, recuperar, restablecer).
 * Web en celular: la ruta arriba y la hoja con el formulario debajo. Escritorio: ruta a la izquierda.
 * Dentro de la app: pantalla limpia con botón de regreso arriba, como en las apps nativas
 * (la ilustración ya se vio en la bienvenida).
 */
export function TarjetaAcceso({
  titulo,
  atras = "/bienvenida",
  children,
}: {
  titulo: string;
  /** A dónde lleva el botón de regreso dentro de la app. */
  atras?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="acceso flex min-h-dvh flex-col lg:grid lg:grid-cols-[1fr_minmax(28rem,36rem)]">
      <nav className="acceso-barra solo-app sticky top-0 z-10 items-center bg-superficie px-2 pt-[env(safe-area-inset-top)]">
        {/* replace: al entrar, la bienvenida y el acceso no quedan detrás en el historial. */}
        <Link href={atras} replace={atras === "/bienvenida"} className="btn btn-quieto btn-redondo boton-barra" aria-label="Regresar">
          <ChevronLeft className="size-7" strokeWidth={2.25} aria-hidden />
        </Link>
      </nav>
      <div className="solo-web relative flex-col overflow-hidden px-5 pt-[calc(1.25rem+env(safe-area-inset-top))] lg:sticky lg:top-0 lg:h-dvh lg:p-10">
        <Link href="/" className="relative z-10 self-start rounded-xl" aria-label="Ir al inicio">
          <Marca />
        </Link>
        <div className="mx-auto mt-4 mb-8 w-full max-w-sm overflow-hidden rounded-[var(--radius-tarjeta)] border border-borde bg-crema-2 lg:my-auto lg:max-w-xl">
          <RutaViva className="mx-auto block h-40 w-auto lg:h-auto lg:w-full" />
        </div>
        <p className="hidden max-w-md text-lg text-gris lg:block">
          Envíos y recolección en la cabecera municipal de Zongolica. Sigues el recorrido en el mapa y pagas en efectivo al recibir.
        </p>
      </div>
      <div className="acceso-hoja relative -mt-4 flex-1 rounded-t-[var(--radius-hoja)] bg-superficie px-5 pt-8 pb-12 sm:px-8 lg:mt-0 lg:flex lg:min-h-dvh lg:flex-col lg:justify-center lg:rounded-none lg:px-12">
        <Aparecer className="mx-auto flex w-full max-w-md flex-col gap-6">
          <h1 className="rotulo text-[2.75rem]">{titulo}</h1>
          {children}
        </Aparecer>
      </div>
    </main>
  );
}
