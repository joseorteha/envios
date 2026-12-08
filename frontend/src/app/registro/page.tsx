import type { Metadata } from "next";
import { Suspense } from "react";

import { AccesoGoogle } from "@/componentes/acceso-google";
import { TarjetaAcceso } from "@/componentes/tarjeta-acceso";
import { Cargando } from "@/componentes/ui";

import { FormularioRegistro } from "./formulario";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Registro() {
  return (
    <TarjetaAcceso titulo="Crear cuenta">
      <Suspense fallback={<Cargando />}>
        <AccesoGoogle>
          <FormularioRegistro />
        </AccesoGoogle>
      </Suspense>
    </TarjetaAcceso>
  );
}
