"use client";

import { ArrowRight, Banknote, ClipboardList, EyeOff, Handshake, MapPinned, Navigation } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PieLista, useListaPaginada } from "@/componentes/lista";
import { MapaDisponibles } from "@/componentes/mapas";
import { GrillaPedidos, TarjetaPedido } from "@/componentes/pedido";
import { Aviso, Boton, Pestanas, Titulo, Vacio, EsqueletoTarjetas } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { useConsulta } from "@/lib/ganchos";
import { ESTADOS } from "@/lib/estados";
import { formatoDinero } from "@/lib/formato";
import type { Configuracion, Pagina, Pedido, PedidoDisponible } from "@/lib/tipos";

/** Si ya lleva un pedido, lo primero es poder volver a él (como el viaje activo en una app de transporte). */
function EntregaEnCurso({ pedidos }: { pedidos: Pedido[] }) {
  if (!pedidos.length) return null;
  const p = pedidos[0];
  return (
    <Link
      href={`/pedido?id=${p.id}`}
      className="mb-5 flex items-center gap-4 rounded-[var(--radius-tarjeta)] bg-tinta p-4 text-blanco transition-[scale] duration-150 active:scale-[0.99] sm:p-5"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-coral text-tinta">
        <Navigation className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold">
          {pedidos.length === 1 ? "Tienes una entrega en curso" : `Tienes ${pedidos.length} entregas en curso`}
        </span>
        <span className="block truncate text-sm text-blanco/75">
          {p.folio} · {ESTADOS[p.estado].texto} · {p.direccion_destino}
        </span>
      </span>
      <span className="hidden items-center gap-1 font-bold sm:flex">
        Continuar <ArrowRight className="size-5" aria-hidden />
      </span>
      <ArrowRight className="size-5 shrink-0 sm:hidden" aria-hidden />
    </Link>
  );
}

function Resumen({ total, config }: { total: number; config: Configuracion | undefined }) {
  const datos = [
    { Icono: ClipboardList, valor: String(total), texto: total === 1 ? "solicitud" : "solicitudes" },
    { Icono: Banknote, valor: config ? formatoDinero(config.tarifa_servicio) : "—", texto: "por servicio" },
    { Icono: MapPinned, valor: config ? `${(config.zona_radio_m / 1000).toFixed(1)} km` : "—", texto: "radio de zona" },
  ];
  return (
    <ul className="mb-5 grid grid-cols-3 gap-2">
      {datos.map(({ Icono, valor, texto }) => (
        <li key={texto} className="hoja flex flex-col gap-1 p-3 sm:p-4">
          <Icono className="size-5 text-iris" aria-hidden />
          <span className="num text-xl font-extrabold sm:text-2xl">{valor}</span>
          <span className="text-xs text-gris sm:text-sm">{texto}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Disponibles() {
  const router = useRouter();
  const [vista, setVista] = useState<"lista" | "mapa">("lista");
  const lista = useListaPaginada<PedidoDisponible>("pedidos/disponibles/", 15_000);
  const zona = useConsulta<Configuracion>("configuracion/");
  const enCurso = useConsulta<Pagina<Pedido>>("pedidos/?activos=true", 20_000);
  const [ocupado, setOcupado] = useState<{ id: number; accion: string } | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "error" | "info"; texto: string } | null>(null);
  const [resaltado, setResaltado] = useState<number | null>(null);

  const quitar = (id: number) => lista.setItems((items) => items.filter((p) => p.id !== id));

  async function aceptar(id: number) {
    setOcupado({ id, accion: "aceptar" });
    setAviso(null);
    try {
      await api(`pedidos/${id}/aceptar/`, { metodo: "POST" });
      router.push(`/pedido?id=${id}`);
    } catch (e) {
      setOcupado(null);
      if (e instanceof ApiError && e.status === 409) {
        quitar(id);
        setAviso({ tipo: "info", texto: "Otro repartidor tomó este pedido primero. Hay más solicitudes abajo." });
      } else {
        setAviso({ tipo: "error", texto: e instanceof ApiError ? e.message : "Algo salió mal." });
      }
    }
  }

  async function ocultar(id: number) {
    setOcupado({ id, accion: "ocultar" });
    try {
      await api(`pedidos/${id}/ocultar/`, { metodo: "POST" });
      quitar(id);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) quitar(id);
      else setAviso({ tipo: "error", texto: e instanceof ApiError ? e.message : "Algo salió mal." });
    } finally {
      setOcupado(null);
    }
  }

  function elegirEnMapa(id: number) {
    setVista("lista");
    setResaltado(id);
    requestAnimationFrame(() => document.getElementById(`pedido-${id}`)?.scrollIntoView({ block: "center" }));
  }

  return (
    <>
      <Titulo texto="El primero que acepta se queda con el pedido. La dirección exacta y el teléfono del cliente se ven al aceptar.">
        Disponibles
      </Titulo>
      <EntregaEnCurso pedidos={enCurso.datos?.results ?? []} />
      <Resumen total={lista.cargando ? 0 : lista.total} config={zona.datos} />
      <Pestanas
        etiqueta="Ver como"
        valor={vista}
        onCambio={setVista}
        opciones={[
          { valor: "lista", texto: "Lista" },
          { valor: "mapa", texto: "Mapa" },
        ]}
      />
      {aviso && (
        <Aviso tipo={aviso.tipo} className="mb-4">
          {aviso.texto}
        </Aviso>
      )}
      {lista.cargando ? (
        <EsqueletoTarjetas />
      ) : lista.items.length === 0 ? (
        <Vacio
          titulo="Sin solicitudes por ahora"
          texto="Esta lista se actualiza sola. Te avisaremos en la campana cuando llegue una nueva."
        />
      ) : vista === "mapa" && zona.datos ? (
        <MapaDisponibles zona={zona.datos} pedidos={lista.items} onElegir={elegirEnMapa} />
      ) : (
        <GrillaPedidos
          items={lista.items}
          claseItem={(p) => (resaltado === p.id ? "rounded-[var(--radius-tarjeta)] ring-2 ring-iris" : undefined)}
          render={(p) => (
            <TarjetaPedido
              pedido={p}
              acciones={
                <>
                  <Boton
                    tamano="grande"
                    className="flex-1"
                    cargando={ocupado?.id === p.id && ocupado.accion === "aceptar"}
                    disabled={!!ocupado}
                    onClick={() => aceptar(p.id)}
                  >
                    <Handshake className="size-5" aria-hidden /> Aceptar
                  </Boton>
                  <Boton
                    variante="secundario"
                    tamano="grande"
                    cargando={ocupado?.id === p.id && ocupado.accion === "ocultar"}
                    disabled={!!ocupado}
                    onClick={() => ocultar(p.id)}
                    aria-label={`Ocultar ${p.folio}`}
                  >
                    <EyeOff className="size-5" aria-hidden />
                  </Boton>
                </>
              }
            />
          )}
        />
      )}
      <PieLista lista={lista} />
    </>
  );
}
