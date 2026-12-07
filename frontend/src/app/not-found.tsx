import type { Metadata } from "next";
import Link from "next/link";

import { Ilustracion } from "@/componentes/ilustraciones";
import { Marca } from "@/componentes/ui";

export const metadata: Metadata = { title: "No encontrado" };

export default function NoEncontrado() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10">
      <Marca />
      <Ilustracion tipo="perdido" />
      <h1 className="rotulo text-[2.75rem]">
        No encontramos <em className="text-iris not-italic">esta página</em>
      </h1>
      <p className="text-gris">Puede que el enlace esté incompleto o que la página ya no exista.</p>
      <Link href="/" className="btn btn-primario btn-grande">
        Volver al inicio
      </Link>
    </main>
  );
}
