"use client";

import { ArrowRight, Banknote, ChevronRight, Clock, MapPinned, Package, PackageOpen, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { GrillaPedidos, MiniProgreso, TarjetaPedido } from "@/componentes/pedido";
import { Avatar, EsqueletoTarjetas, Pestanas, PuntoVivo, Vacio } from "@/componentes/ui";
import { sembrarPedido } from "@/lib/cache";
import { titular } from "@/lib/estados";
import { formatoDinero } from "@/lib/formato";
import { useConsulta } from "@/lib/ganchos";
import { useSesion } from "@/lib/sesion";
import type { Configuracion, Pagina, Pedido } from "@/lib/tipos";

function saludo() {
  const h = new Date().getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

/** El pedido que va en curso, arriba de todo y a un toque (como el viaje activo en una app de transporte). */
function PedidoEnCurso({ pedidos }: { pedidos: Pedido[] }) {
  if (!pedidos.length) return null;
  const p = pedidos[0];
  const [antes, resalta = "", despues = ""] = titular(p.estado, "cliente").split("*");
  const otros = pedidos.length - 1;
  return (
    <Link
      href={`/pedido?id=${p.id}`}
      onClick={() => sembrarPedido(p)}
      aria-label={`Ver pedido ${p.folio}`}
      className="flex flex-col gap-4 rounded-[var(--radius-tarjeta)] tema-claro bg-tinta p-5 text-blanco shadow-flota transition-[scale] duration-150 active:scale-[0.99]"
    >
      <span className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-bold text-coral">
          <PuntoVivo color="bg-coral" />
          {p.estado === "pendiente" ? "Buscando repartidor" : "Tu pedido en curso"}
        </span>
        <span className="num text-blanco/60">{p.folio}</span>
      </span>
      <span className="rotulo text-[2rem] leading-[1.05]">
        {antes}
        <em className="text-coral not-italic">{resalta}</em>
        {despues}
      </span>
      <MiniProgreso estado={p.estado} oscuro />
      <span className="flex items-center gap-3">
        {p.repartidor ? (
          <>
            <Avatar
              nombre={p.repartidor.nombre_completo}
              foto={p.repartidor.foto_url}
              className="size-10 text-base ring-2 ring-blanco/25"
            />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-xs text-blanco/60">Tu repartidor</span>
              <span className="block truncate font-bold">{p.repartidor.nombre_completo}</span>
            </span>
          </>
        ) : (
          <span className="min-w-0 flex-1 truncate text-sm text-blanco/75">
            {p.zona_origen || p.direccion_origen} → {p.zona_destino || p.direccion_destino}
          </span>
        )}
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-blanco px-4 py-2 text-sm font-bold text-tinta">
          Ver <ArrowRight className="size-4" aria-hidden />
        </span>
      </span>
      {otros > 0 && (
        <span className="-mt-1 text-sm text-blanco/60">
          y {otros} {otros === 1 ? "pedido más" : "pedidos más"} en curso
        </span>
      )}
    </Link>
  );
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
  const activos = useConsulta<Pagina<Pedido>>("pedidos/?activos=true", 15_000);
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
          <PedidoEnCurso pedidos={activos.datos?.results ?? []} />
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
