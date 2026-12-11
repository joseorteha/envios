"use client";

import { BellRing } from "lucide-react";
import { useEffect, useState } from "react";

import { permisoAvisos, pedirPermisoAvisos, type PermisoAvisos } from "@/lib/nativo";

import { Boton } from "./ui";

/**
 * Invitación a activar los avisos del teléfono, en el momento en que sirven (p. ej. al esperar
 * que acepten un pedido). Solo en la app, solo si aún no se ha preguntado; si la persona dice que
 * no, no vuelve a aparecer.
 */
export function ActivarAvisos({ texto, className = "" }: { texto: string; className?: string }) {
  const [permiso, setPermiso] = useState<PermisoAvisos | null>(null);
  useEffect(() => {
    permisoAvisos().then(setPermiso);
  }, []);
  if (permiso !== "prompt" && permiso !== "prompt-with-rationale") return null;
  return (
    <div className={`hoja flex items-center gap-3 p-4 ${className}`}>
      <span aria-hidden className="icono-fila size-10 rounded-xl bg-iris">
        <BellRing className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">Activa los avisos</p>
        <p className="text-sm text-gris">{texto}</p>
      </div>
      <Boton tamano="compacto" onClick={async () => setPermiso(await pedirPermisoAvisos())}>
        Activar
      </Boton>
    </div>
  );
}
