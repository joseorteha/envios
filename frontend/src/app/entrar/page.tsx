import type { Metadata } from "next";
import { Suspense } from "react";

import { TarjetaAcceso } from "@/componentes/tarjeta-acceso";
import { Cargando } from "@/componentes/ui";

import { FormularioEntrar } from "./formulario";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function Entrar() {
  return (
    <TarjetaAcceso titulo="Iniciar sesión">
      <Suspense fallback={<Cargando />}>
        <FormularioEntrar />
      </Suspense>
    </TarjetaAcceso>
  );
}
