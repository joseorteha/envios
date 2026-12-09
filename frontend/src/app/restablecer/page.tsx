import type { Metadata } from "next";
import { Suspense } from "react";

import { TarjetaAcceso } from "@/componentes/tarjeta-acceso";
import { Cargando } from "@/componentes/ui";

import { FormularioRestablecer } from "./formulario";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default function Restablecer() {
  return (
    <TarjetaAcceso titulo="Nueva contraseña" atras="/entrar">
      <Suspense fallback={<Cargando />}>
        <FormularioRestablecer />
      </Suspense>
    </TarjetaAcceso>
  );
}
