"use client";

import { Check, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";

import { ESTADOS, RECORRIDO, TIPOS } from "@/lib/estados";
import { formatoDinero, formatoDistancia, formatoFechaHora } from "@/lib/formato";
import { distanciaM } from "@/lib/geo";
import { useDistanciaCalles, useLlegada } from "@/lib/ruta";
import { sembrarPedido } from "@/lib/cache";
import { useSesion } from "@/lib/sesion";
import type { CambioEstado, EstadoPedido, Pedido, PedidoDisponible, Punto } from "@/lib/tipos";

import { ICONO_TIPO } from "./iconos";
import { Avatar, ESCALON, EstadoBadge, PIEZA, SALIDA } from "./ui";

/* ---------- Ruta A → B (aro → punto lleno, unidos por una línea punteada) ---------- */

export interface Parada {
  titulo: React.ReactNode;
  detalle?: React.ReactNode;
  extra?: React.ReactNode;
}

function MarcaParada({ letra }: { letra: "A" | "B" }) {
  return letra === "A" ? (
    <span aria-hidden className="mt-1 size-3.5 shrink-0 rounded-[3px] bg-tinta" />
  ) : (
    <span aria-hidden className="mt-1 size-3.5 shrink-0 rounded-full border-2 border-tinta bg-coral" />
  );
}

export function Ruta({ desde, hasta, grande = false }: { desde: Parada; hasta: Parada; grande?: boolean }) {
  const fila = (letra: "A" | "B", p: Parada, etiqueta: string) => (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <MarcaParada letra={letra} />
        {letra === "A" && (
          <span
            aria-hidden
            className="mt-1 w-0.5 flex-1 bg-tinta"
          />
        )}
      </div>
      <div className={`flex min-w-0 flex-col gap-0.5 ${letra === "A" ? "pb-4" : ""}`}>
        <span className="sr-only">{etiqueta}: </span>
        <p className={`font-bold break-words ${grande ? "text-lg" : ""}`}>{p.titulo}</p>
        {p.detalle && <p className="text-sm break-words text-gris">{p.detalle}</p>}
        {p.extra}
      </div>
    </div>
  );
  return (
    <div>
      {fila("A", desde, "Recoge en")}
      {fila("B", hasta, "Entrega en")}
    </div>
  );
}

function lugar(zona: string, direccion: string) {
  return zona || direccion;
}

/** Distancia del recorrido por calles (OSRM). Mientras llega, la distancia en línea recta. */
function DistanciaRecorrido({ origen, destino }: { origen: Punto; destino: Punto }) {
  const calles = useDistanciaCalles(origen, destino);
  return (
    <span className="num rounded-full bg-crema px-2.5 py-1 font-semibold text-tinta">
      ≈{" "}
      {calles
        ? `${formatoDistancia(calles.metros)} por calles`
        : `${formatoDistancia(distanciaM(origen, destino))} entre puntos`}
    </span>
  );
}

/* ---------- Avance en tramos ---------- */

/**
 * Cuatro tramos (lo toman, va por él, va en camino, llega), como en las apps de comida: los hechos
 * llenos y el actual se va llenando. No se muestra si el pedido ya terminó.
 */
export function MiniProgreso({ estado, oscuro = false }: { estado: EstadoPedido; oscuro?: boolean }) {
  if (estado === "entregado" || estado === "cancelado") return null;
  const paso = RECORRIDO.indexOf(estado);
  const lleno = oscuro ? "bg-coral" : "bg-iris";
  return (
    <span className="flex gap-1.5" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`relative h-1 flex-1 overflow-hidden rounded-full ${oscuro ? "bg-blanco/20" : "bg-borde"}`}>
          {i < paso && <span className={`absolute inset-0 ${lleno}`} />}
          {i === paso && <span className={`tramo-vivo absolute inset-0 ${lleno}`} />}
        </span>
      ))}
    </span>
  );
}

/* ---------- Tarjeta de pedido (listas) ---------- */

/** Con `href` toda la tarjeta es un enlace; las `acciones` van debajo, fuera del enlace. */
export function TarjetaPedido({
  pedido,
  href,
  acciones,
}: {
  pedido: Pedido | PedidoDisponible;
  href?: string;
  acciones?: React.ReactNode;
}) {
  const completo = "estado" in pedido;
  const IconoTipo = ICONO_TIPO[pedido.tipo];
  // Con quién se coordina: el cliente ve a su repartidor y el repartidor al cliente (con su foto).
  const { usuario } = useSesion();
  const persona = !completo
    ? null
    : usuario?.rol === "cliente"
      ? pedido.repartidor && { etiqueta: "Tu repartidor", ...pedido.repartidor }
      : usuario?.rol === "repartidor"
        ? { etiqueta: "Cliente", ...pedido.cliente }
        : null;
  const desde = completo ? pedido.zona_origen && pedido.direccion_origen : "";
  const hasta = completo ? pedido.zona_destino && pedido.direccion_destino : "";
  const cuerpo = (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {completo ? (
          <EstadoBadge estado={pedido.estado} />
        ) : (
          <span className="text-sm text-gris">{formatoFechaHora(pedido.creado_en)}</span>
        )}
        <span className="num text-xs text-gris">{pedido.folio}</span>
      </div>
      {completo && <MiniProgreso estado={pedido.estado} />}
      {completo ? (
        <Ruta
          desde={{ titulo: lugar(pedido.zona_origen, pedido.direccion_origen), detalle: desde || undefined }}
          hasta={{ titulo: lugar(pedido.zona_destino, pedido.direccion_destino), detalle: hasta || undefined }}
        />
      ) : (
        // En la bolsa de disponibles solo se conoce la zona: la dirección exacta se ve al aceptar.
        <Ruta
          desde={{ titulo: pedido.zona_origen || "Zona de recolección", detalle: "Dirección exacta al aceptar" }}
          hasta={{ titulo: pedido.zona_destino || "Zona de entrega", detalle: "Dirección exacta al aceptar" }}
        />
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gris">
        <span className="flex min-w-0 items-start gap-2">
          <IconoTipo className="size-5 shrink-0 text-tinta" />
          <span className="line-clamp-2">
            <span className="font-semibold text-tinta">{TIPOS[pedido.tipo]}</span> · {pedido.descripcion_paquete}
          </span>
        </span>
        {!completo && <DistanciaRecorrido origen={pedido.origen} destino={pedido.destino} />}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-borde pt-4">
        {persona ? (
          <span className="flex min-w-0 items-center gap-2.5">
            <Avatar nombre={persona.nombre_completo} foto={persona.foto_url} className="size-9 text-base" />
            <span className="min-w-0 leading-tight">
              <span className="block text-xs text-gris">{persona.etiqueta}</span>
              <span className="block truncate text-sm font-bold">{persona.nombre_completo}</span>
            </span>
          </span>
        ) : (
          <span className="text-sm text-gris">Efectivo al entregar</span>
        )}
        <span className="flex shrink-0 items-center gap-1">
          <span className="num text-2xl font-bold">{formatoDinero(pedido.costo)}</span>
          {href && (
            <ChevronRight
              className="size-5 text-gris transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden
            />
          )}
        </span>
      </div>
    </div>
  );

  return (
    <article className="hoja h-full overflow-hidden">
      {href ? (
        <Link
          href={href}
          // Abre al instante: el detalle ya tiene lo que muestra la tarjeta.
          onClick={() => completo && sembrarPedido(pedido)}
          aria-label={`Pedido ${pedido.folio}`}
          className="group block transition-[background-color,scale] duration-150 hover:bg-fondo active:scale-[0.98]"
        >
          {cuerpo}
        </Link>
      ) : (
        cuerpo
      )}
      {acciones && <div className="flex flex-wrap gap-2 px-5 pb-5">{acciones}</div>}
    </article>
  );
}

/** Rejilla de tarjetas que entran una tras otra. */
export function GrillaPedidos<T extends { id: number }>({
  items,
  render,
  claseItem,
}: {
  items: T[];
  render: (item: T) => React.ReactNode;
  claseItem?: (item: T) => string | undefined;
}) {
  return (
    <motion.ul variants={ESCALON} initial="oculto" animate="visible" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p) => (
        <motion.li key={p.id} id={`pedido-${p.id}`} variants={PIEZA} className={claseItem?.(p)}>
          {render(p)}
        </motion.li>
      ))}
    </motion.ul>
  );
}

/* ---------- Titular del estado ---------- */

/** "Va *en camino*": lo que va entre asteriscos sale en iris. Cambia con un deslizamiento corto. */
export function Titular({ texto, cancelado = false }: { texto: string; cancelado?: boolean }) {
  const partes = texto.split("*");
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.h1
        key={texto}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: SALIDA } }}
        exit={{ opacity: 0, y: -8, transition: { duration: 0.15 } }}
        className="rotulo text-[2.6rem] sm:text-5xl"
      >
        {partes.map((p, i) =>
          i % 2 ? (
            <em key={i} className={`not-italic ${cancelado ? "text-alto" : "text-iris"}`}>
              {p}
            </em>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </motion.h1>
    </AnimatePresence>
  );
}

/* ---------- Línea de tiempo ---------- */

/** Pasos hechos con hora real; los que faltan, "Por ocurrir". */
export function LineaTiempo({ estado, historial }: { estado: EstadoPedido; historial: CambioEstado[] }) {
  // Último registro por estado (si el pedido se soltó y se volvió a aceptar, cuenta el más reciente).
  const porEstado = new Map<EstadoPedido, CambioEstado>();
  for (const h of historial) porEstado.set(h.estado_nuevo, h);

  const pasos: EstadoPedido[] =
    estado === "cancelado"
      ? [...RECORRIDO.filter((e) => porEstado.has(e) && e !== "entregado"), "cancelado"]
      : RECORRIDO;
  const actual = pasos.indexOf(estado);

  return (
    <ol className="flex flex-col">
      {pasos.map((e, i) => {
        const h = porEstado.get(e);
        const hecho = i < actual;
        const esActual = i === actual;
        const cancelado = e === "cancelado";
        const { texto } = ESTADOS[e];
        return (
          <li key={e} className="relative flex gap-4 pb-6 last:pb-0" aria-current={esActual ? "step" : undefined}>
            {i < pasos.length - 1 && (
              <span
                aria-hidden
                className={`absolute top-7 bottom-1 left-[11px] w-0.5 ${
                  hecho ? "bg-iris" : "bg-[repeating-linear-gradient(var(--color-borde-2)_0_4px,transparent_4px_9px)]"
                }`}
              />
            )}
            <span aria-hidden className="relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center">
              {hecho || (esActual && e === "entregado") ? (
                <span className="flex size-6 items-center justify-center rounded-full bg-iris text-blanco">
                  <Check className="size-4" strokeWidth={3} />
                </span>
              ) : esActual ? (
                <>
                  {!cancelado && <span className="absolute inset-0 animate-latido rounded-full bg-iris" />}
                  <span
                    className={`relative size-6 rounded-full border-[5px] bg-fondo ${cancelado ? "border-alto" : "border-iris"}`}
                  />
                </>
              ) : (
                <span className="size-6 rounded-full border-2 border-borde-2 bg-superficie" />
              )}
            </span>
            <div className="min-w-0">
              <p className={`font-bold ${hecho || esActual ? "" : "text-gris-2"} ${esActual && cancelado ? "text-alto" : ""}`}>
                {texto}
              </p>
              <p className="text-sm text-gris">
                {h ? formatoFechaHora(h.creado_en) : hecho || esActual ? "" : "Por ocurrir"}
                {h?.usuario && ` · ${h.usuario}`}
              </p>
              {h?.nota && <p className="mt-1 text-sm break-words text-tinta/80">{h.nota}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Momento de entrega ---------- */

/** El único momento con rebote de la app: el círculo iris entra con resorte y suelta una onda. */
const CHISPAS = Array.from({ length: 12 }, (_, i) => {
  const angulo = (i / 12) * Math.PI * 2;
  const lejos = i % 2 ? 58 : 46;
  return { x: Math.cos(angulo) * lejos, y: Math.sin(angulo) * lejos, rot: (angulo * 180) / Math.PI, corta: i % 3 === 0 };
});

export function MomentoEntrega() {
  return (
    <span className="relative inline-flex size-16 shrink-0 items-center justify-center" role="img" aria-label="Entregado">
      {CHISPAS.map((c, i) => (
        <motion.span
          key={i}
          aria-hidden
          className={`absolute rounded-full bg-iris ${c.corta ? "h-1.5 w-1.5" : "h-1 w-3"}`}
          style={{ rotate: c.rot }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
          animate={{ x: c.x, y: c.y, opacity: [0, 1, 0], scale: 1 }}
          transition={{ duration: 0.75, ease: SALIDA, delay: 0.12 }}
        />
      ))}
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full bg-iris"
        initial={{ scale: 1, opacity: 0.6 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ duration: 0.9, ease: SALIDA, delay: 0.15 }}
      />
      <motion.span
        aria-hidden
        className="relative flex size-16 items-center justify-center rounded-full bg-iris text-blanco"
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", duration: 0.5, bounce: 0.45 }}
      >
        <Check className="size-9" strokeWidth={3} />
      </motion.span>
    </span>
  );
}

/* ---------- Ruta viva: dónde va el pedido entre A y B ---------- */

const AVANCE: Record<EstadoPedido, number> = {
  pendiente: 0,
  aceptado: 0.08,
  en_recoleccion: 0.16,
  en_camino: 0.5,
  entregado: 1,
  cancelado: 0,
};

/**
 * Barra A → B con el repartidor encima. En camino, el avance sale de lo que le falta por
 * calles hasta B sobre el recorrido completo (OSRM); sin ruta, en línea recta; sin
 * posición, se queda a la mitad.
 */
export function ProgresoRuta({
  estado,
  origen,
  destino,
  posicion,
}: {
  estado: EstadoPedido;
  origen: Punto;
  destino: Punto;
  posicion: Punto | null;
}) {
  const enCamino = estado === "en_camino" && !!posicion;
  const recorrido = useDistanciaCalles(origen, destino, enCamino);
  const restante = useLlegada(enCamino ? posicion : null, destino);
  if (estado === "cancelado") return null;
  let avance = AVANCE[estado];
  if (enCamino && posicion) {
    const porCalles = !!recorrido && !!restante;
    const total = porCalles ? recorrido.metros : distanciaM(origen, destino);
    const falta = porCalles ? restante.metros : distanciaM(posicion, destino);
    if (total > 0) avance = Math.min(Math.max(1 - falta / total, 0.2), 0.95);
  }
  const moviendo = estado === "en_recoleccion" || estado === "en_camino";
  const resorte = { type: "spring", duration: 0.8, bounce: 0.15 } as const;

  return (
    <div className="flex flex-col gap-2" role="img" aria-label={`Avance del pedido: ${Math.round(avance * 100)} %`}>
      <div className="relative mx-2 h-6">
        <span
          aria-hidden
          className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-[repeating-linear-gradient(90deg,var(--color-borde-2)_0_5px,transparent_5px_10px)]"
        />
        <motion.span
          aria-hidden
          className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 origin-left rounded-full bg-iris"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: avance }}
          transition={resorte}
        />
        <span aria-hidden className="absolute top-1/2 -left-2 size-4 -translate-y-1/2 rounded-[4px] bg-tinta" />
        <span
          aria-hidden
          className={`absolute top-1/2 -right-2 size-4 -translate-y-1/2 rounded-full ${avance >= 1 ? "border-2 border-tinta bg-coral" : "border-2 border-borde-2 bg-superficie"}`}
        />
        {estado !== "pendiente" && estado !== "entregado" && (
          <motion.span
            aria-hidden
            className="absolute inset-y-0 left-0 w-full"
            initial={{ x: "0%" }}
            animate={{ x: `${avance * 100}%` }}
            transition={resorte}
          >
            <span className="absolute top-1/2 left-0 flex size-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center">
              {moviendo && <span className="absolute inset-0 animate-latido rounded-full bg-iris" />}
              <span className="relative size-5 rounded-full border-4 border-fondo bg-tinta" />
            </span>
          </motion.span>
        )}
      </div>
      <div className="flex justify-between text-xs font-bold text-gris">
        <span>Recoge</span>
        <span>Entrega</span>
      </div>
    </div>
  );
}
