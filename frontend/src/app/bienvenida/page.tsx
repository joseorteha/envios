import type { Metadata } from "next";

import { Bienvenida } from "./bienvenida";

export const metadata: Metadata = { title: "Bienvenida" };

/** Primera pantalla de la app móvil (como las apps nativas): marca, qué hace y dos botones. */
export default function PaginaBienvenida() {
  return <Bienvenida />;
}
