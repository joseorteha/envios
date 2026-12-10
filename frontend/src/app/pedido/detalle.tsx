"use client";

import { ArrowLeft, ChevronLeft, Navigation, Phone } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Dialogo } from "@/componentes/dialogo";
import { MapaPedido } from "@/componentes/mapas";
import { DeslizaParaConfirmar } from "@/componentes/desliza";
import { LineaTiempo, MomentoEntrega, ProgresoRuta, Ruta, Titular } from "@/componentes/pedido";
import { CompartirUbicacion, EstadoSenal, useRecorrido, useSeguimiento } from "@/componentes/seguimiento";
import { Avatar, Aviso, Boton, Cargando, RESORTE } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { CON_SEGUIMIENTO, FINALES, TIPOS, titular } from "@/lib/estados";
import { formatoDinero, formatoFechaHora } from "@/lib/formato";
import { useAltoVentana, useConsulta, useEsAncho } from "@/lib/ganchos";
import { enlaceGoogleMaps, enlaceWaze } from "@/lib/geo";
import { INICIO_POR_ROL, useSesion } from "@/lib/sesion";
import type { CambioEstado, Pedido, Posicion, Punto, Recorrido, UsuarioPublico } from "@/lib/tipos";

function Navegar({ punto }: { punto: Punto }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <a href={enlaceGoogleMaps(punto)} target="_blank" rel="noreferrer" className="btn btn-secundario btn-compacto">
        <Navigation className="size-4 text-iris" aria-hidden /> Google Maps
      </a>
      <a href={enlaceWaze(punto)} target="_blank" rel="noreferrer" className="btn btn-secundario btn-compacto">
        <Navigation className="size-4 text-iris" aria-hidden /> Waze
      </a>
    </div>
  );
}

function Persona({ titulo, persona }: { titulo: string; persona: UsuarioPublico }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar nombre={persona.nombre_completo} foto={persona.foto_url} />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-gris">{titulo}</p>
        <p className="truncate font-bold">{persona.nombre_completo}</p>
      </div>
      {persona.telefono && (
        <a
          href={`tel:${persona.telefono}`}
          className="btn btn-secundario btn-redondo"
          aria-label={`Llamar a ${persona.nombre_completo}`}
        >
          <Phone className="size-5 text-iris" aria-hidden />
        </a>
      )}
    </div>
  );
}

function textoDistancia(m: number) {
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`;
}

/** Resumen del camino real con la clave de colores del mapa. */
function ResumenCamino({ camino, terminado }: { camino: Recorrido; terminado: boolean }) {
  const minutos =
    camino.inicio && camino.fin ? Math.max(1, Math.round((Date.parse(camino.fin) - Date.parse(camino.inicio)) / 60_000)) : 0;
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p>
        <span className="font-bold">{terminado ? "Camino que siguió el repartidor" : "Lleva recorrido"}:</span>{" "}
        <span className="num">{textoDistancia(camino.distancia_m)}</span>
        {minutos > 0 && <span className="num"> en {minutos} min</span>}
      </p>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gris">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className={`h-1 w-6 rounded-full ${terminado ? "bg-tinta" : "bg-gris-2"}`} />
          {terminado ? "Camino real" : "Ya recorrido"}
        </span>
        {terminado ? (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-0 w-6 border-t-2 border-dashed border-iris/60" /> Ruta sugerida
          </span>
        ) : (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-1 w-6 rounded-full bg-iris" /> Lo que le falta
          </span>
        )}
      </p>
    </div>
  );
}

/** Bloque de la hoja: separado por una línea, nunca una tarjeta dentro de otra. */
function Bloque({ children, titulo }: { children: React.ReactNode; titulo?: string }) {
  return (
    <section className="flex flex-col gap-4 border-t border-borde pt-5" aria-label={titulo}>
      {children}
    </section>
  );
}

type Dialogos = "cancelar" | "soltar" | "entregar" | null;

export function DetallePedido() {
  const id = Number(useSearchParams().get("id"));
  const { usuario } = useSesion();
  const router = useRouter();
  const valido = Number.isInteger(id) && id > 0;
  const pedido = useConsulta<Pedido>(valido ? `pedidos/${id}/` : null, 15_000);
  const historial = useConsulta<CambioEstado[]>(valido ? `pedidos/${id}/historial/` : null);
  const [dialogo, setDialogo] = useState<Dialogos>(null);
  const [accion, setAccion] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pagoRecibido, setPagoRecibido] = useState(true);
  const [miPosicion, setMiPosicion] = useState<Posicion | null>(null);
  // Celular: la hoja se arrastra hacia abajo para ver más mapa.
  const [expandido, setExpandido] = useState(false);
  const esAncho = useEsAncho();
  const altoVentana = useAltoVentana();

  const p = pedido.datos;
  const rol = usuario?.rol ?? "cliente";
  const esRepartidor = rol === "repartidor";
  const conSeguimiento = !!p && CON_SEGUIMIENTO.includes(p.estado);
  const posicionRemota = useSeguimiento(id, conSeguimiento && !esRepartidor);
  const camino = useRecorrido(id, conSeguimiento, !!p && FINALES.includes(p.estado));

  // Recargar el historial cuando cambia el estado.
  const estado = p?.estado;
  const recargarHistorial = historial.recargar;
  useEffect(() => {
    if (estado) recargarHistorial();
  }, [estado, recargarHistorial]);

  const alPosicion = useCallback((pos: Posicion) => setMiPosicion(pos), []);
  const recargarPedido = pedido.recargar;
  const alTerminar = useCallback(() => {
    recargarPedido();
  }, [recargarPedido]);

  if (!valido) return <Aviso tipo="error">No encontramos ese pedido.</Aviso>;
  if (pedido.cargando) return <Cargando />;
  if (!p) return <Aviso tipo="error">{pedido.error?.message ?? "No encontramos ese pedido."}</Aviso>;

  async function ejecutar(nombre: string, ruta: string, datos?: unknown) {
    setAccion(nombre);
    setError(null);
    try {
      pedido.setDatos(await api<Pedido>(`pedidos/${id}/${ruta}/`, { metodo: "POST", datos: datos ?? {} }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Algo salió mal.");
      pedido.recargar();
    } finally {
      setAccion(null);
    }
  }

  async function conDialogo(ruta: string, datos: unknown) {
    // Los errores se muestran dentro del diálogo (lo maneja <Dialogo>).
    pedido.setDatos(await api<Pedido>(`pedidos/${id}/${ruta}/`, { metodo: "POST", datos }));
  }

  const final = FINALES.includes(p.estado);
  const puedeCancelar =
    (rol === "cliente" && (p.estado === "pendiente" || p.estado === "aceptado")) ||
    (rol === "administrador" && !final);
  const volver =
    rol === "repartidor" ? "/repartidor/entregas" : rol === "administrador" ? "/admin/pedidos" : INICIO_POR_ROL.cliente;
  const posicion = esRepartidor ? miPosicion : posicionRemota;
  // Hoja recogida: tapa 32 % de la ventana + el borde redondo. Bajada: solo el borde.
  const recorrido = Math.round(altoVentana * 0.32);
  const bajada = !esAncho && expandido ? recorrido : 0;
  const tapado = esAncho ? 0 : expandido ? 28 : recorrido + 28;

  const acciones = (
    <>
      {esRepartidor && p.estado === "aceptado" && (
        <>
          <DeslizaParaConfirmar
            texto="Desliza para salir a recoger"
            cargando={accion === "avanzar"}
            onConfirmar={() => ejecutar("avanzar", "avanzar")}
          />
          <Boton variante="quieto" className="text-gris" onClick={() => setDialogo("soltar")}>
            Soltar pedido
          </Boton>
        </>
      )}
      {esRepartidor && p.estado === "en_recoleccion" && (
        <DeslizaParaConfirmar
          texto="Desliza: ya tengo el paquete"
          cargando={accion === "avanzar"}
          onConfirmar={() => ejecutar("avanzar", "avanzar")}
        />
      )}
      {esRepartidor && p.estado === "en_camino" && (
        <DeslizaParaConfirmar texto="Desliza para entregar" onConfirmar={() => setDialogo("entregar")} />
      )}
      {esRepartidor && p.estado === "entregado" && p.pago?.estado === "pendiente" && (
        <Boton tamano="grande" cargando={accion === "pago"} onClick={() => ejecutar("pago", "confirmar-pago")}>
          Confirmar que recibí el pago
        </Boton>
      )}
      {puedeCancelar && (
        <Boton variante="secundario" tamano="grande" className="text-alto" onClick={() => setDialogo("cancelar")}>
          Cancelar pedido
        </Boton>
      )}
    </>
  );
  const hayAcciones =
    puedeCancelar ||
    (esRepartidor &&
      (["aceptado", "en_recoleccion", "en_camino"].includes(p.estado) ||
        (p.estado === "entregado" && p.pago?.estado === "pendiente")));

  return (
    <div className="-mx-4 -mt-6 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* Mapa: ocupa la parte de arriba en celular; columna fija a la izquierda en escritorio. */}
      <div className="relative h-[78dvh] min-h-96 lg:sticky lg:top-[88px] lg:h-[calc(100dvh-112px)]">
        <MapaPedido
          origen={p.origen}
          destino={p.destino}
          repartidor={conSeguimiento ? posicion : null}
          recorrido={camino?.puntos}
          siguiente={p.estado === "en_recoleccion" ? p.origen : p.estado === "en_camino" ? p.destino : null}
          alto="100%"
          margen={[48, 72]}
          conHoja
          tapado={tapado}
          buscando={p.estado === "pendiente"}
          className="h-full lg:rounded-[var(--radius-tarjeta)]"
        />
        <div className="mapa-controles pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-3">
          <Link href={volver} aria-label="Volver" className="btn btn-redondo vidrio boton-barra pointer-events-auto text-tinta">
            <ArrowLeft className="size-5 ios-app:hidden" aria-hidden />
            <ChevronLeft className="hidden size-7 ios-app:block" strokeWidth={2.25} aria-hidden />
          </Link>
          {conSeguimiento && !esRepartidor && (
            <div className="pointer-events-auto min-w-0">
              <EstadoSenal posicion={posicionRemota} />
            </div>
          )}
        </div>
      </div>

      {/* Hoja con el pedido */}
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: bajada, opacity: 1 }}
        transition={RESORTE}
        className="hoja-pedido relative z-10 -mt-[calc(32dvh+28px)] flex flex-col gap-5 rounded-t-[var(--radius-hoja)] bg-superficie px-5 pt-1 lg:mt-0 lg:rounded-[var(--radius-tarjeta)] lg:px-8 lg:pt-8"
      >
        <motion.button
          type="button"
          aria-label={expandido ? "Subir la hoja del pedido" : "Bajar la hoja para ver más mapa"}
          aria-expanded={!expandido}
          onTap={() => setExpandido(!expandido)}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={0.3}
          onDragEnd={(_, info) => {
            if (info.offset.y > 30) setExpandido(true);
            else if (info.offset.y < -30) setExpandido(false);
          }}
          className="mx-auto flex h-8 w-28 cursor-grab touch-none items-center justify-center active:cursor-grabbing lg:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-gris-2" />
        </motion.button>

        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 text-sm text-gris">
            <span>
              {TIPOS[p.tipo]} · {formatoFechaHora(p.creado_en)}
            </span>
            <span className="num">{p.folio}</span>
          </div>
          <div className="flex items-center gap-4">
            {p.estado === "entregado" && <MomentoEntrega />}
            <Titular texto={titular(p.estado, rol)} cancelado={p.estado === "cancelado"} />
          </div>
          {rol === "cliente" && p.estado === "pendiente" && (
            <p className="text-gris">Te avisamos en la campana cuando un repartidor lo acepte.</p>
          )}
          <ProgresoRuta estado={p.estado} origen={p.origen} destino={p.destino} posicion={conSeguimiento ? posicion : null} />
        </header>

        {p.estado === "cancelado" && p.motivo_cancelacion && (
          <Aviso tipo="error">Motivo: {p.motivo_cancelacion}</Aviso>
        )}

        <Bloque titulo="Ruta">
          <Ruta
            grande
            desde={{
              titulo: p.direccion_origen,
              detalle: [p.zona_origen, p.referencias_origen && `Ref.: ${p.referencias_origen}`].filter(Boolean).join(" · ") || undefined,
              extra: esRepartidor && (p.estado === "aceptado" || p.estado === "en_recoleccion") && <Navegar punto={p.origen} />,
            }}
            hasta={{
              titulo: p.direccion_destino,
              detalle: [p.zona_destino, p.referencias_destino && `Ref.: ${p.referencias_destino}`].filter(Boolean).join(" · ") || undefined,
              extra: esRepartidor && p.estado === "en_camino" && <Navegar punto={p.destino} />,
            }}
          />
          <p className="text-gris">
            <span className="font-bold text-tinta">Paquete:</span> {p.descripcion_paquete}
          </p>
        </Bloque>

        {((rol !== "cliente" && p.cliente) || (rol !== "repartidor" && p.repartidor)) && (
          <Bloque titulo="Personas">
            {rol !== "cliente" && <Persona titulo="Cliente" persona={p.cliente} />}
            {rol !== "repartidor" && p.repartidor && <Persona titulo="Repartidor" persona={p.repartidor} />}
          </Bloque>
        )}

        <Bloque titulo="Cobro">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-gris">Efectivo al entregar</p>
              {p.pago && (
                <p className={`text-sm font-bold ${p.pago.estado === "realizado" ? "text-iris" : "text-ambar"}`}>
                  {p.pago.estado === "realizado" ? "Pagado" : "Pago pendiente"}
                </p>
              )}
            </div>
            <p className="num text-4xl font-bold">{formatoDinero(p.costo)}</p>
          </div>
        </Bloque>

        {conSeguimiento && esRepartidor && (
          <CompartirUbicacion pedidoId={p.id} onPosicion={alPosicion} onTerminado={alTerminar} />
        )}

        <Bloque titulo="Seguimiento">
          <h2 className="text-lg font-extrabold">Seguimiento</h2>
          {camino && camino.puntos.length > 1 && <ResumenCamino camino={camino} terminado={final} />}
          <LineaTiempo estado={p.estado} historial={historial.datos ?? []} />
        </Bloque>

        {rol === "cliente" && !final && !puedeCancelar && (
          <p className="text-sm text-gris">Ya no se puede cancelar: el repartidor fue a recolectar el paquete.</p>
        )}

        {/* Pie con las acciones: se queda abajo mientras la hoja está en pantalla. */}
        <div
          className={`sticky bottom-0 -mx-5 mt-1 flex flex-col gap-3 border-t border-borde bg-superficie/95 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:-mx-8 lg:rounded-b-[var(--radius-tarjeta)] lg:px-8 lg:pb-8 ${
            hayAcciones || error ? "" : "hidden"
          }`}
        >
          {error && <Aviso tipo="error">{error}</Aviso>}
          {hayAcciones && <div className="flex flex-col gap-2">{acciones}</div>}
        </div>
        {!hayAcciones && !error && <div className="pb-6 lg:pb-3" />}
      </motion.div>

      <Dialogo
        abierto={dialogo === "cancelar"}
        onCerrar={() => setDialogo(null)}
        titulo="¿Cancelar este pedido?"
        texto={
          rol === "administrador"
            ? "Quedará en la bitácora y se avisará al cliente y al repartidor."
            : "Se avisará al repartidor si ya lo aceptó."
        }
        pedirMotivo="Motivo de la cancelación"
        confirmar="Cancelar pedido"
        peligro
        onConfirmar={(motivo) => conDialogo("cancelar", { motivo })}
      />
      <Dialogo
        abierto={dialogo === "soltar"}
        onCerrar={() => setDialogo(null)}
        titulo="¿Soltar este pedido?"
        texto="Vuelve a la lista de disponibles para otros repartidores y ya no lo verás."
        pedirMotivo="¿Por qué lo sueltas?"
        confirmar="Soltar pedido"
        peligro
        onConfirmar={async (motivo) => {
          // Después de soltarlo, el pedido ya no es de este repartidor.
          await api(`pedidos/${id}/soltar/`, { metodo: "POST", datos: { motivo } });
          router.replace("/repartidor");
        }}
      />
      <Dialogo
        abierto={dialogo === "entregar"}
        onCerrar={() => setDialogo(null)}
        titulo="Entregar pedido"
        texto={
          <>
            Cobra <strong className="num text-tinta">{formatoDinero(p.costo)}</strong> en efectivo.
          </>
        }
        confirmar="Confirmar entrega"
        onConfirmar={() => conDialogo("entregar", { pago_recibido: pagoRecibido })}
      >
        <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-crema p-4 font-bold">
          <input
            type="checkbox"
            className="size-5"
            checked={pagoRecibido}
            onChange={(e) => setPagoRecibido(e.target.checked)}
          />
          Recibí el pago en efectivo
        </label>
        {!pagoRecibido && <p className="text-sm text-gris">El pago quedará pendiente; podrás confirmarlo después.</p>}
      </Dialogo>
    </div>
  );
}
