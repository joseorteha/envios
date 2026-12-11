"use client";

import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { animate, motion, useReducedMotion, type Variants } from "motion/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { ESTADOS } from "@/lib/estados";

import { Ilustracion } from "./ilustraciones";
import type { EstadoPedido } from "@/lib/tipos";

/* ---------- Movimiento (valores de better-motion: 12 px, 300 ms, escalón de 100 ms, salidas de 150 ms) ---------- */

export const SALIDA = [0.2, 0, 0, 1] as const;
export const RESORTE = { type: "spring", duration: 0.3, bounce: 0 } as const;

/** Contenedor que hace aparecer a sus hijos `PIEZA` uno tras otro. */
export const ESCALON: Variants = {
  oculto: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.04 } },
};

export const PIEZA: Variants = {
  oculto: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: SALIDA } },
};

/** Bloque que entra con los valores de PIEZA (para secciones sueltas). */
export function Aparecer({
  children,
  className = "",
  retraso = 0,
}: {
  children: React.ReactNode;
  className?: string;
  retraso?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: SALIDA, delay: retraso }}
    >
      {children}
    </motion.div>
  );
}

/** Como `Aparecer`, pero espera a que el bloque entre en pantalla (una sola vez). */
export function AlVer({
  children,
  className = "",
  retraso = 0,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  retraso?: number;
  as?: "div" | "li";
}) {
  const Elemento = as === "li" ? motion.li : motion.div;
  return (
    <Elemento
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ duration: 0.3, ease: SALIDA, delay: retraso }}
    >
      {children}
    </Elemento>
  );
}

/* ---------- Marca ---------- */

/** Imagotipo oficial de Toma y Va (public/marca). En fondos tinta va la versión en negativo. */
export function Marca({ tamano = "normal", negativo = false }: { tamano?: "normal" | "grande"; negativo?: boolean }) {
  const alto = tamano === "grande" ? 40 : 28;
  const imagen = (version: "color" | "negativo", className: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={version}
      src={`/marca/imagotipo-horizontal-${version}.svg`}
      alt="Toma y Va"
      width={Math.round((alto * 289.551) / 60)}
      height={alto}
      style={{ height: alto, width: "auto" }}
      className={className}
    />
  );
  if (negativo) return imagen("negativo", "block");
  // En modo oscuro se muestra la versión en negativo (globals.css).
  return (
    <>
      {imagen("color", "marca-color block")}
      {imagen("negativo", "marca-negativo hidden")}
    </>
  );
}

/* ---------- Estados de espera y vacío ---------- */

export function PuntoVivo({ className = "", color = "bg-iris" }: { className?: string; color?: string }) {
  return (
    <span aria-hidden className={`relative inline-flex size-2.5 shrink-0 ${className}`}>
      <span className={`absolute inset-0 animate-latido rounded-full ${color}`} />
      <span className={`relative size-2.5 rounded-full ${color}`} />
    </span>
  );
}

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <p role="status" className="flex items-center justify-center gap-3 py-16 text-gris">
      <PuntoVivo />
      {texto}
    </p>
  );
}

export function Vacio({
  titulo,
  texto,
  accion,
}: {
  titulo: string;
  texto: string;
  /** `replace`: no deja la pantalla actual en el historial (p. ej. un pedido que ya no existe). */
  accion?: { href: string; texto: string; replace?: boolean };
}) {
  return (
    <Aparecer className="hoja flex flex-col items-center gap-3 px-6 py-12 text-center">
      <Ilustracion tipo="vacio" />
      <p className="mt-2 text-xl font-extrabold tracking-tight">{titulo}</p>
      <p className="max-w-sm text-gris">{texto}</p>
      {accion && (
        <Link href={accion.href} replace={accion.replace} className="btn btn-primario mt-3">
          {accion.texto}
        </Link>
      )}
    </Aparecer>
  );
}

/* ---------- Controles ---------- */

type BotonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  /** "marca": coral, para la acción principal sobre un fondo tinta. */
  variante?: "primario" | "secundario" | "peligro" | "quieto" | "marca";
  tamano?: "grande" | "normal" | "compacto";
  cargando?: boolean;
};

/** Botón con estado de carga: el indicador reemplaza al texto y el ancho no cambia. */
export function Boton({
  variante = "primario",
  tamano = "normal",
  cargando = false,
  className = "",
  children,
  disabled,
  ...resto
}: BotonProps) {
  const t = tamano === "grande" ? "btn-grande" : tamano === "compacto" ? "btn-compacto" : "";
  return (
    <button
      type="button"
      {...resto}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={`btn btn-${variante} ${t} relative ${className}`}
    >
      <span className={`inline-flex items-center gap-2 ${cargando ? "invisible" : ""}`}>{children}</span>
      {cargando && (
        <span className="absolute inset-0 flex items-center justify-center">
          <LoaderCircle className="size-5 animate-spin" aria-hidden />
          <span className="sr-only">Procesando</span>
        </span>
      )}
    </button>
  );
}

type CampoProps = React.InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  multilinea?: boolean;
};

export function Campo({ etiqueta, error, ayuda, multilinea, className = "", ...resto }: CampoProps) {
  const id = useId();
  // Contraseñas: botón de ojo para ver lo escrito, como en las apps nativas.
  const esClave = resto.type === "password";
  const [verClave, setVerClave] = useState(false);
  const desc = error ? `${id}-error` : ayuda ? `${id}-ayuda` : undefined;
  const comunes = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": desc,
  } as const;
  return (
    <div className={`campo flex flex-col gap-2 ${className}`}>
      <label htmlFor={id}>{etiqueta}</label>
      {multilinea ? (
        <textarea
          {...comunes}
          {...(resto as unknown as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : esClave ? (
        <div className="relative">
          <input {...comunes} {...resto} type={verClave ? "text" : "password"} className="pr-14" />
          <button
            type="button"
            onClick={() => setVerClave((v) => !v)}
            aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
            aria-pressed={verClave}
            className="absolute inset-y-0 right-1 my-auto flex size-11 items-center justify-center rounded-full text-gris"
          >
            {verClave ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        </div>
      ) : (
        <input {...comunes} {...resto} />
      )}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-semibold text-alto">
          {error}
        </p>
      ) : ayuda ? (
        <p id={`${id}-ayuda`} className="text-sm text-gris">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}

export function Aviso({
  tipo = "info",
  children,
  className = "",
}: {
  tipo?: "info" | "error" | "exito" | "espera";
  children: React.ReactNode;
  className?: string;
}) {
  const clase = tipo === "info" ? "" : `aviso-${tipo}`;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: SALIDA }}
      role={tipo === "error" ? "alert" : "status"}
      className={`aviso ${clase} ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  const { texto, Icono, clase } = ESTADOS[estado];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap ${clase}`}
    >
      <Icono className="size-4" aria-hidden />
      {texto}
    </span>
  );
}

/** Foto de perfil (la subida o la de Google). Sin foto, o si no carga, queda la inicial del nombre. */
export function Avatar({ nombre, foto, className = "" }: { nombre: string; foto?: string; className?: string }) {
  const inicial = nombre.trim().charAt(0).toUpperCase() || "?";
  const [fallo, setFallo] = useState<string | null>(null);
  const conFoto = !!foto && fallo !== foto;
  return (
    <span
      aria-hidden
      className={`avatar flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-crema-2 text-lg font-extrabold text-tinta ${className}`}
    >
      {conFoto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={foto}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFallo(foto)}
          className="size-full object-cover"
        />
      ) : (
        inicial
      )}
    </span>
  );
}

export function Titulo({
  children,
  extra,
  texto,
}: {
  children: React.ReactNode;
  extra?: React.ReactNode;
  texto?: React.ReactNode;
}) {
  return (
    <Aparecer className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="rotulo text-[2.5rem] sm:text-5xl">{children}</h1>
        {texto && <p className="max-w-xl text-gris">{texto}</p>}
      </div>
      {extra}
    </Aparecer>
  );
}

/** Control segmentado: la pastilla se desliza a la opción elegida. En iPhone es el control de iOS (globals.css). */
export function Pestanas<T extends string>({
  opciones,
  valor,
  onCambio,
  etiqueta,
  className = "mb-5",
}: {
  opciones: { valor: T; texto: string }[];
  valor: T;
  onCambio: (v: T) => void;
  etiqueta: string;
  className?: string;
}) {
  const grupo = useId();
  return (
    <div role="group" aria-label={etiqueta} className={`segmentado ${className}`}>
      {opciones.map((o) => {
        const activa = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            aria-pressed={activa}
            onClick={() => onCambio(o.valor)}
            className="segmentado-opcion"
          >
            {activa && (
              <motion.span
                layoutId={`pestana-${grupo}`}
                transition={RESORTE}
                className="segmentado-pastilla"
                aria-hidden
              />
            )}
            <span className="relative">{o.texto}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Esqueletos de carga (solo opacidad, sin mover nada) ---------- */

export function Hueso({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block animate-pulse rounded-lg bg-crema ${className}`} />;
}

/** Tarjetas de pedido "vacías" mientras llega la lista. */
export function EsqueletoTarjetas({ cuantas = 3 }: { cuantas?: number }) {
  return (
    <div role="status" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Cargando…</span>
      {Array.from({ length: cuantas }, (_, i) => (
        <div key={i} className="hoja flex flex-col gap-4 p-5" style={{ animationDelay: `${i * 120}ms` }}>
          <div className="flex justify-between">
            <Hueso className="h-7 w-28 rounded-full" />
            <Hueso className="h-4 w-20" />
          </div>
          <div className="flex gap-3">
            <div className="flex flex-col items-center gap-1 pt-1">
              <Hueso className="size-3.5 rounded-full" />
              <Hueso className="h-8 w-0.5" />
              <Hueso className="size-3.5 rounded-full" />
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <Hueso className="h-5 w-3/4" />
              <Hueso className="h-4 w-1/2" />
              <Hueso className="mt-3 h-5 w-2/3" />
            </div>
          </div>
          <div className="flex items-end justify-between border-t border-borde pt-4">
            <Hueso className="h-4 w-28" />
            <Hueso className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Filas de tabla o lista mientras llegan los datos. */
export function EsqueletoFilas({ cuantas = 4 }: { cuantas?: number }) {
  return (
    <div role="status" className="hoja divide-y divide-borde">
      <span className="sr-only">Cargando…</span>
      {Array.from({ length: cuantas }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-5">
          <Hueso className="size-10 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Hueso className="h-4 w-1/3" />
            <Hueso className="h-3.5 w-1/2" />
          </div>
          <Hueso className="h-7 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/* ---------- Cifra que cuenta hacia arriba ---------- */

/** Anima de 0 (o del valor anterior) al valor nuevo. Los lectores de pantalla oyen solo el valor final. */
export function Contador({
  valor,
  formato = (n) => Math.round(n).toLocaleString("es-MX"),
  className = "",
}: {
  valor: number;
  formato?: (n: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const previo = useRef(0);
  const quieto = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (quieto) {
      el.textContent = formato(valor);
      previo.current = valor;
      return;
    }
    const control = animate(previo.current, valor, {
      duration: 0.9,
      ease: SALIDA,
      onUpdate: (v) => {
        el.textContent = formato(v);
      },
    });
    previo.current = valor;
    return () => control.stop();
    // `formato` suele ser una función nueva en cada render: solo importa el valor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor, quieto]);
  return (
    <span className={className}>
      <span ref={ref} aria-hidden>
        {formato(valor)}
      </span>
      <span className="sr-only">{formato(valor)}</span>
    </span>
  );
}
