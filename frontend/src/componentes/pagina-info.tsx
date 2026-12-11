"use client";

import { ArrowLeft, ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { Aparecer, Marca } from "./ui";

/**
 * Marco de las páginas de información (ayuda, términos, privacidad): se pueden abrir con o sin
 * sesión, desde el registro o desde el perfil. Regresar vuelve a donde estaba.
 */
export function PaginaInfo({
  titulo,
  bajada,
  children,
}: {
  titulo: string;
  bajada?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const regresar = () => (window.history.length > 1 ? router.back() : router.replace("/"));
  return (
    <main className="pagina-info min-h-dvh pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <nav className="sticky top-0 z-10 border-b border-borde bg-fondo/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 px-3">
          <button type="button" onClick={regresar} className="btn btn-quieto btn-redondo boton-barra" aria-label="Regresar">
            <ChevronLeft className="size-7 android-app:hidden" strokeWidth={2.25} aria-hidden />
            <ArrowLeft className="hidden size-6 android-app:block" aria-hidden />
          </button>
          <Marca />
        </div>
      </nav>
      <Aparecer className="mx-auto flex max-w-2xl flex-col gap-8 px-5 pt-8">
        <header className="flex flex-col gap-2">
          <h1 className="rotulo text-[2.5rem]">{titulo}</h1>
          {bajada && <p className="text-gris">{bajada}</p>}
        </header>
        {children}
      </Aparecer>
    </main>
  );
}

/** Una sección de texto de las páginas de información. */
export function Apartado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="texto-info flex flex-col gap-3">
      <h2 className="text-xl font-extrabold tracking-tight">{titulo}</h2>
      {children}
    </section>
  );
}
