"use client";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { Titulo, Vacio, EsqueletoFilas } from "@/componentes/ui";
import { ESTADOS } from "@/lib/estados";
import { formatoDinero, formatoFechaHora } from "@/lib/formato";
import type { EstadoPedido, RegistroBitacora } from "@/lib/tipos";

const ACCIONES: Record<string, string> = {
  aprobar_repartidor: "Aprobó repartidor",
  desactivar_cuenta: "Desactivó cuenta",
  reactivar_cuenta: "Reactivó cuenta",
  cambiar_configuracion: "Cambió tarifa o zona",
  cancelar_pedido: "Canceló pedido",
};

/** Cómo se lee cada campo de la configuración y su valor. */
const CAMPOS: Record<string, { nombre: string; valor: (v: string) => string }> = {
  tarifa_servicio: { nombre: "Tarifa por servicio", valor: (v) => formatoDinero(v) },
  zona_radio_m: { nombre: "Radio de la zona", valor: (v) => `${(Number(v) / 1000).toLocaleString("es-MX", { maximumFractionDigits: 2 })} km` },
  zona_centro_lat: { nombre: "Latitud del centro", valor: (v) => Number(v).toFixed(5) },
  zona_centro_lng: { nombre: "Longitud del centro", valor: (v) => Number(v).toFixed(5) },
};

/**
 * El servidor guarda la descripción en texto técnico (nombres de campo y de acción).
 * Aquí se convierte en líneas legibles; si algo no coincide, se muestra tal cual.
 */
function describir(r: RegistroBitacora): string[] {
  const d = r.descripcion ?? "";
  if (r.accion === "cambiar_configuracion") {
    return d.split("; ").map((cambio) => {
      const m = cambio.match(/^(\w+): (.*) → (.*)$/);
      const campo = m && CAMPOS[m[1]];
      return campo && m ? `${campo.nombre}: ${campo.valor(m[2])} → ${campo.valor(m[3])}` : cambio;
    });
  }
  if (r.accion === "cancelar_pedido") {
    return [
      d.replace(/en estado '(\w+)'/, (_, e: string) => `cuando estaba ${(ESTADOS[e as EstadoPedido]?.texto ?? e).toLowerCase()}`),
    ];
  }
  // Acciones sobre cuentas: "correo: accion. Motivo: ..."
  const m = d.match(/^([^:\s]+@[^:\s]+): \w+(?:\. Motivo: ([\s\S]*))?$/);
  if (m) return [`Cuenta: ${m[1]}`, ...(m[2] ? [`Motivo: ${m[2]}`] : [])];
  return [d];
}

/** "Nombre <correo> (Rol)" → "Nombre". */
function autor(texto: string) {
  return texto.split(" <")[0];
}

export default function Bitacora() {
  const lista = useListaPaginada<RegistroBitacora>("admin/bitacora/");
  return (
    <>
      <Titulo texto="Acciones administrativas, de la más reciente a la más antigua.">Bitácora</Titulo>
      {lista.cargando ? (
        <EsqueletoFilas />
      ) : lista.items.length === 0 ? (
        <Vacio titulo="Sin registros" texto="Aquí aparecerán las acciones del administrador." />
      ) : (
        <ol className="hoja divide-y divide-borde">
          {lista.items.map((r) => (
            <li key={r.id} className="grid gap-1 p-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <span className="num text-sm text-gris">{formatoFechaHora(r.creado_en)}</span>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="font-bold">{ACCIONES[r.accion] ?? r.accion}</p>
                {describir(r).map((linea, i) => (
                  <p key={i} className="break-words text-gris">
                    {linea}
                  </p>
                ))}
                <p className="text-sm text-gris-2">Por {autor(r.usuario)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <PieLista lista={lista} />
    </>
  );
}
