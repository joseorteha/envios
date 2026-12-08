"use client";

import { Check, Package, Route } from "lucide-react";

import { Aviso } from "@/componentes/ui";

export type RolRegistro = "cliente" | "repartidor";

/** "¿Cómo vas a usar el servicio?": cliente o repartidor. Lo usan el registro con correo y el de Google. */
export function SelectorRol({ valor, onCambio }: { valor: RolRegistro; onCambio: (rol: RolRegistro) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-[0.9375rem] font-semibold">¿Cómo vas a usar el servicio?</legend>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["cliente", "Enviar o recibir", "Registro pedidos", Package],
            ["repartidor", "Repartir", "Entrego pedidos", Route],
          ] as const
        ).map(([opcion, titulo, texto, Icono]) => {
          const elegido = valor === opcion;
          return (
            <label
              key={opcion}
              className={`relative flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 transition-[border-color,background-color,scale] duration-150 active:scale-[0.97] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-iris ${
                elegido ? "border-iris bg-crema" : "border-borde hover:border-gris-2"
              }`}
            >
              <input
                type="radio"
                name="rol"
                value={opcion}
                checked={elegido}
                onChange={() => onCambio(opcion)}
                className="sr-only"
              />
              <Icono className={`size-6 ${elegido ? "text-iris" : "text-gris"}`} aria-hidden />
              <span className="font-extrabold">{titulo}</span>
              <span className="text-sm font-normal text-gris">{texto}</span>
              {elegido && (
                <span aria-hidden className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-iris text-blanco">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
              )}
            </label>
          );
        })}
      </div>
      {valor === "repartidor" && (
        <Aviso tipo="espera" className="text-sm">
          Las cuentas de repartidor las aprueba el administrador antes de poder aceptar pedidos.
        </Aviso>
      )}
    </fieldset>
  );
}
