"use client";

import { Banknote, ChevronRight, Clock, MapPinned, Package, PackageOpen, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { GrillaPedidos, TarjetaPedido } from "@/componentes/pedido";
import { EsqueletoTarjetas, Pestanas, Vacio } from "@/componentes/ui";
import { formatoDinero } from "@/lib/formato";
import { useConsulta } from "@/lib/ganchos";
import { useSesion } from "@/lib/sesion";
import type { Configuracion, Pedido } from "@/lib/tipos";

function saludo() {
  const h = new Date().getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

/** Atajos a los dos servicios, como los tipos de viaje en una app de transporte. */
function Servicios() {
  const opciones = [
    { tipo: "envio", titulo: "Envío", texto: "Manda algo a otra dirección", Icono: Package, fondo: "bg-coral text-tinta" },
    { tipo: "recoleccion", titulo: "Recolección", texto: "Que pasen por algo y te lo traigan", Icono: PackageOpen, fondo: "bg-iris text-blanco" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {opciones.map(({ tipo, titulo, texto, Icono, fondo }) => (
        <Link
          key={tipo}
          href={`/cliente/nuevo?tipo=${tipo}`}
          className="hoja flex flex-col gap-3 p-4 transition-[border-color,scale] duration-150 hover:border-borde-2 active:scale-[0.98] sm:p-5"
        >
          <span className={`flex size-12 items-center justify-center rounded-2xl ${fondo}`}>
            <Icono className="size-6" aria-hidden />
          </span>
          <span>
            <span className="block text-lg font-extrabold">{titulo}</span>
            <span className="block text-sm text-gris">{texto}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

function Informacion({ config }: { config: Configuracion | null }) {
  const filas = [
    {
      Icono: Banknote,
      titulo: "Pagas en efectivo",
      texto: config ? `Tarifa fija de ${formatoDinero(config.tarifa_servicio)} por servicio, al recibir.` : "Al recibir, directo al repartidor.",
    },
    { Icono: MapPinned, titulo: "Zona de servicio", texto: "Cabecera municipal de Zongolica. El mapa te avisa si un punto queda fuera." },
    { Icono: Clock, titulo: "Puedes cancelar", texto: "Mientras el repartidor todavía no sale a recoger tu paquete." },
  ];
  return (
    <section className="hoja p-5" aria-labelledby="t-info">
      <h2 id="t-info" className="mb-1 text-lg font-extrabold">
        Bueno saber
      </h2>
      <ul className="divide-y divide-borde">
        {filas.map(({ Icono, titulo, texto }) => (
          <li key={titulo} className="flex gap-3 py-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-crema text-tinta">
              <Icono className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block font-bold">{titulo}</span>
              <span className="block text-sm text-gris">{texto}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function InicioCliente() {
  const { usuario } = useSesion();
  const [vista, setVista] = useState<"activos" | "finalizados">("activos");
  const lista = useListaPaginada<Pedido>(`pedidos/?${vista}=true`, vista === "activos" ? 20_000 : null);
  const config = useConsulta<Configuracion>("configuracion/");
  const nombre = usuario?.nombre_completo.split(" ")[0] ?? "";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4">
          <div>
            <p className="text-gris">
              {saludo()}
              {nombre && `, ${nombre}`}
            </p>
            <h1 className="rotulo text-[2.6rem] sm:text-5xl">¿Qué movemos hoy?</h1>
          </div>
          {/* El buscador de las apps de viaje: un toque y empieza el pedido. */}
          <Link
            href="/cliente/nuevo"
            className="flex min-h-16 items-center gap-3 rounded-2xl bg-crema px-4 text-lg font-bold transition-colors hover:bg-crema-2"
          >
            <Search className="size-6 shrink-0" aria-hidden />
            <span className="flex-1">¿Dónde recogemos?</span>
            <span className="flex items-center gap-1 rounded-full bg-superficie px-3 py-1.5 text-sm font-bold shadow-flota">
              Nuevo <ChevronRight className="size-4" aria-hidden />
            </span>
          </Link>
          <Servicios />
        </header>

        <section aria-labelledby="t-pedidos" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="t-pedidos" className="text-2xl font-extrabold">
              Tus pedidos
            </h2>
            <Pestanas
              etiqueta="Mostrar"
              valor={vista}
              onCambio={setVista}
              opciones={[
                { valor: "activos", texto: "En curso" },
                { valor: "finalizados", texto: "Historial" },
              ]}
            />
          </div>
          {lista.cargando ? (
            <EsqueletoTarjetas />
          ) : lista.items.length === 0 ? (
            vista === "activos" ? (
              <Vacio
                titulo="No tienes pedidos en curso"
                texto="Cuando registres un envío lo verás aquí, con su estado y el recorrido del repartidor."
              />
            ) : (
              <Vacio titulo="Todavía no hay historial" texto="Aquí aparecerán los pedidos entregados o cancelados." />
            )
          ) : (
            <GrillaPedidos
              key={vista}
              items={lista.items}
              render={(p) => <TarjetaPedido pedido={p} href={`/pedido?id=${p.id}`} />}
            />
          )}
          <PieLista lista={lista} />
        </section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-[88px]">
        <Informacion config={config.datos ?? null} />
      </aside>
    </div>
  );
}
