"use client";

import { ArrowRight, Banknote, ChevronRight, ClipboardList, EyeOff, Handshake, Navigation, PackageCheck, Power } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

import { ActivarAvisos } from "@/componentes/activar-avisos";
import { PieLista, useListaPaginada } from "@/componentes/lista";
import { MapaDisponibles } from "@/componentes/mapas";
import { GrillaPedidos, MiniProgreso, TarjetaPedido } from "@/componentes/pedido";
import { Aviso, Boton, Pestanas, PuntoVivo, Titulo, Vacio, EsqueletoTarjetas } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { sembrarPedido } from "@/lib/cache";
import { useConsulta } from "@/lib/ganchos";
import { ESTADOS } from "@/lib/estados";
import { formatoDinero } from "@/lib/formato";
import { vibrar } from "@/lib/nativo";
import { useSesion } from "@/lib/sesion";
import type { Configuracion, Pagina, Pedido, PedidoDisponible, ResumenRepartidor, Usuario } from "@/lib/tipos";

/** Si ya lleva un pedido, lo primero es poder volver a él (como el viaje activo en una app de transporte). */
function EntregaEnCurso({ pedidos }: { pedidos: Pedido[] }) {
  if (!pedidos.length) return null;
  const p = pedidos[0];
  return (
    <Link
      href={`/pedido?id=${p.id}`}
      onClick={() => sembrarPedido(p)}
      className="mb-5 flex items-center gap-4 rounded-[var(--radius-tarjeta)] tema-claro bg-tinta p-4 text-blanco transition-[scale] duration-150 active:scale-[0.99] sm:p-5"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-coral text-tinta">
        <Navigation className="size-6" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="block font-extrabold">
          {pedidos.length === 1 ? "Tienes una entrega en curso" : `Tienes ${pedidos.length} entregas en curso`}
        </span>
        <span className="block truncate text-sm text-blanco/75">
          {p.folio} · {ESTADOS[p.estado].texto} · {p.direccion_destino}
        </span>
        <MiniProgreso estado={p.estado} oscuro />
      </span>
      <span className="hidden items-center gap-1 font-bold sm:flex">
        Continuar <ArrowRight className="size-5" aria-hidden />
      </span>
      <ArrowRight className="size-5 shrink-0 sm:hidden" aria-hidden />
    </Link>
  );
}

/** El día del repartidor de un vistazo: lo que hay por tomar, lo que ya entregó y lo que cobró. */
function Resumen({ total, dia }: { total: number | null; dia: ResumenRepartidor | undefined }) {
  const datos = [
    {
      Icono: ClipboardList,
      valor: total === null ? "—" : String(total),
      texto: total === 1 ? "solicitud" : "solicitudes",
    },
    { Icono: PackageCheck, valor: dia ? String(dia.entregas_hoy) : "—", texto: "entregas hoy" },
    { Icono: Banknote, valor: dia ? formatoDinero(dia.cobrado_hoy) : "—", texto: "cobrado hoy", href: "/repartidor/cobrado" },
  ];
  return (
    <ul className="mb-5 grid grid-cols-3 gap-2">
      {datos.map(({ Icono, valor, texto, href }) => {
        const contenido = (
          <>
            <span className="flex items-center justify-between">
              <Icono className="size-5 text-iris" aria-hidden />
              {href && <ChevronRight className="size-4 text-gris-2" aria-hidden />}
            </span>
            <span className="num text-xl font-extrabold sm:text-2xl">{valor}</span>
            <span className="text-xs text-gris sm:text-sm">{texto}</span>
          </>
        );
        return (
          <li key={texto}>
            {href ? (
              <Link
                href={href}
                aria-label={`${valor} ${texto}: ver lo cobrado por día`}
                className="hoja flex h-full flex-col gap-1 p-3 transition-[scale] duration-150 active:scale-[0.98] sm:p-4"
              >
                {contenido}
              </Link>
            ) : (
              <div className="hoja flex h-full flex-col gap-1 p-3 sm:p-4">{contenido}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Conectado o no, como en las apps de reparto: fuera de línea no llegan ni se pueden aceptar
 * solicitudes nuevas, pero las entregas que ya lleva siguen igual.
 */
function Conexion({
  enLinea,
  cambiando,
  onCambiar,
}: {
  enLinea: boolean;
  cambiando: boolean;
  onCambiar: (valor: boolean) => void;
}) {
  if (enLinea) {
    return (
      <div className="hoja mb-5 flex items-center gap-3 py-3 pr-3 pl-4" role="status">
        <PuntoVivo color="bg-exito" />
        <p className="min-w-0 flex-1">
          <span className="block font-extrabold">En línea</span>
          <span className="block text-sm text-gris">Te llegan las solicitudes nuevas.</span>
        </p>
        <Boton variante="secundario" tamano="compacto" cargando={cambiando} onClick={() => onCambiar(false)}>
          Desconectarme
        </Boton>
      </div>
    );
  }
  return (
    <div className="mb-5 flex flex-col items-center gap-4 rounded-[var(--radius-tarjeta)] tema-claro bg-tinta px-6 py-10 text-center text-blanco">
      <span className="flex size-16 items-center justify-center rounded-full bg-blanco/10">
        <Power className="size-7 text-coral" aria-hidden />
      </span>
      <div className="flex flex-col gap-1.5">
        <p className="text-2xl font-extrabold tracking-tight">Estás fuera de línea</p>
        <p className="max-w-sm text-blanco/75">
          No te llegan solicitudes nuevas. Tus entregas en curso siguen igual.
        </p>
      </div>
      <Boton variante="marca" tamano="grande" className="w-full max-w-xs" cargando={cambiando} onClick={() => onCambiar(true)}>
        <Power className="size-5" aria-hidden /> Conectarme
      </Boton>
    </div>
  );
}

// Lee ?pedido= de la dirección (useSearchParams pide un Suspense alrededor).
export default function Pagina() {
  return (
    <Suspense fallback={<EsqueletoTarjetas />}>
      <Disponibles />
    </Suspense>
  );
}

function Disponibles() {
  const router = useRouter();
  const { usuario, recargar } = useSesion();
  // Lo último que respondió el servidor; mientras, lo que trae la sesión.
  const [enLinea, setEnLinea] = useState<boolean | null>(null);
  const conectado = enLinea ?? usuario?.en_linea ?? true;
  const [cambiando, setCambiando] = useState(false);
  const [vista, setVista] = useState<"lista" | "mapa">("lista");
  const lista = useListaPaginada<PedidoDisponible>(conectado ? "pedidos/disponibles/" : null, 15_000);
  const zona = useConsulta<Configuracion>("configuracion/");
  const enCurso = useConsulta<Pagina<Pedido>>("pedidos/?activos=true", 20_000);
  const dia = useConsulta<ResumenRepartidor>("pedidos/resumen/", 60_000);
  const [ocupado, setOcupado] = useState<{ id: number; accion: string } | null>(null);
  const [aviso, setAviso] = useState<{ tipo: "error" | "info"; texto: string } | null>(null);
  // Desde el aviso de una solicitud nueva (/repartidor?pedido=12) o al elegirla en el mapa.
  const delAviso = Number(useSearchParams().get("pedido")) || null;
  const [elegido, setElegido] = useState<number | null>(null);
  const resaltado = elegido ?? delAviso;
  const desdeAviso = !!delAviso && !lista.cargando && !lista.items.some((p) => p.id === delAviso);
  // Las pantallas visitadas siguen ocultas en la página: se busca solo dentro de esta lista.
  const grilla = useRef<HTMLDivElement>(null);
  const mostrar = (id: number, suave: boolean) =>
    grilla.current?.querySelector(`#pedido-${id}`)?.scrollIntoView({ block: "center", behavior: suave ? "smooth" : "auto" });

  useEffect(() => {
    if (delAviso && !lista.cargando) mostrar(delAviso, true);
  }, [delAviso, lista.cargando]);

  const quitar = (id: number) => lista.setItems((items) => items.filter((p) => p.id !== id));

  async function conectar(valor: boolean) {
    setCambiando(true);
    setAviso(null);
    try {
      const u = await api<Usuario>("auth/yo/", { metodo: "PATCH", datos: { en_linea: valor } });
      setEnLinea(u.en_linea ?? valor);
      vibrar(valor ? "exito" : "ligero");
      recargar();
    } catch (e) {
      setAviso({ tipo: "error", texto: e instanceof ApiError ? e.message : "No se pudo cambiar. Revisa tu conexión." });
    } finally {
      setCambiando(false);
    }
  }

  async function aceptar(id: number) {
    setOcupado({ id, accion: "aceptar" });
    setAviso(null);
    try {
      sembrarPedido(await api<Pedido>(`pedidos/${id}/aceptar/`, { metodo: "POST" }));
      router.push(`/pedido?id=${id}`);
    } catch (e) {
      setOcupado(null);
      if (e instanceof ApiError && e.status === 409 && e.message.includes("fuera de línea")) {
        // Se desconectó desde otro teléfono.
        setEnLinea(false);
      } else if (e instanceof ApiError && e.status === 409) {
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
    setElegido(id);
    requestAnimationFrame(() => mostrar(id, false));
  }

  return (
    <>
      <Titulo texto="El primero que acepta se queda con el pedido. La dirección exacta y el teléfono del cliente se ven al aceptar.">
        Disponibles
      </Titulo>
      <EntregaEnCurso pedidos={enCurso.datos?.results ?? []} />
      <Conexion enLinea={conectado} cambiando={cambiando} onCambiar={conectar} />
      {conectado && (
        <ActivarAvisos className="mb-5" texto="Las solicitudes nuevas te llegan también a la barra del teléfono." />
      )}
      <Resumen total={!conectado ? null : lista.cargando ? 0 : lista.total} dia={dia.datos} />
      {!!dia.datos?.por_confirmar && (
        <Aviso tipo="espera" className="mb-5">
          {dia.datos.por_confirmar === 1
            ? "Tienes un cobro por confirmar."
            : `Tienes ${dia.datos.por_confirmar} cobros por confirmar.`}{" "}
          <Link href="/repartidor/entregas" className="font-bold underline underline-offset-2">
            Ver mis entregas
          </Link>
        </Aviso>
      )}
      {aviso && !conectado && (
        <Aviso tipo={aviso.tipo} className="mb-4">
          {aviso.texto}
        </Aviso>
      )}
      {conectado && (
        <>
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
          {!aviso && desdeAviso && (
            <Aviso tipo="info" className="mb-4">
              Esa solicitud ya la tomó otro repartidor o el cliente la canceló. Aquí están las que siguen libres.
            </Aviso>
          )}
          <div ref={grilla}>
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
          </div>
          <PieLista lista={lista} />
        </>
      )}
    </>
  );
}
