"use client";

import {
  BadgeCheck,
  CalendarDays,
  Camera,
  ChevronRight,
  FileText,
  KeyRound,
  LifeBuoy,
  LoaderCircle,
  LogOut,
  Mail,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState } from "react";

import { Dialogo } from "@/componentes/dialogo";
import { iconoLugar } from "@/componentes/icono-lugar";
import { Aparecer, Avatar, Aviso, Boton, Campo, Pestanas, SALIDA } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { useConsulta } from "@/lib/ganchos";
import { vibrar } from "@/lib/nativo";
import { useSesion } from "@/lib/sesion";
import { guardarTema, type Tema, useTema } from "@/lib/tema";
import type { LugarGuardado, Usuario } from "@/lib/tipos";

const ROLES = { cliente: "Cliente", repartidor: "Repartidor", administrador: "Administrador" };

/** Recorta al centro y reduce a 512 px en JPEG: la foto sube ligera aunque venga de la cámara. */
async function prepararFoto(archivo: File): Promise<Blob> {
  const imagen = await createImageBitmap(archivo);
  const lado = Math.min(imagen.width, imagen.height);
  const destino = Math.min(512, lado);
  const lienzo = document.createElement("canvas");
  lienzo.width = destino;
  lienzo.height = destino;
  const ctx = lienzo.getContext("2d");
  if (!ctx) throw new Error("Sin lienzo");
  ctx.drawImage(imagen, (imagen.width - lado) / 2, (imagen.height - lado) / 2, lado, lado, 0, 0, destino, destino);
  imagen.close();
  return new Promise((listo, fallo) =>
    lienzo.toBlob((b) => (b ? listo(b) : fallo(new Error("Sin imagen"))), "image/jpeg", 0.86),
  );
}

/** Foto, nombre y cuenta. Tocar la foto abre la galería o la cámara del teléfono. */
function Cabecera({ usuario }: { usuario: Usuario }) {
  const { recargar } = useSesion();
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tieneFoto = !!usuario.foto_url;

  async function cambiar(accion: () => Promise<unknown>) {
    setSubiendo(true);
    setError(null);
    try {
      await accion();
      await recargar();
      vibrar("exito");
    } catch (err) {
      setError(err instanceof ApiError ? (err.campo("foto") ?? err.message) : "No se pudo leer esa foto. Prueba con otra.");
      vibrar("error");
    } finally {
      setSubiendo(false);
    }
  }

  function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    cambiar(async () => {
      const datos = new FormData();
      datos.append("foto", await prepararFoto(archivo), "foto.jpg");
      await api("auth/yo/foto/", { metodo: "POST", datos });
    });
  }

  return (
    <Aparecer className="perfil-cabecera mb-2 flex items-center gap-4">
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        disabled={subiendo}
        aria-label={tieneFoto ? "Cambiar foto de perfil" : "Agregar foto de perfil"}
        className="perfil-foto relative shrink-0 rounded-full transition-transform duration-150 active:scale-95"
      >
        <Avatar nombre={usuario.nombre_completo} foto={usuario.foto_url} className="size-20 text-4xl" />
        {subiendo && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full tema-claro bg-tinta/50 text-blanco">
            <LoaderCircle className="size-7 animate-spin" aria-hidden />
          </span>
        )}
        <span className="absolute -right-0.5 -bottom-0.5 flex size-8 items-center justify-center rounded-full border-[3px] border-fondo bg-tinta text-blanco">
          <Camera className="size-4" aria-hidden />
        </span>
      </button>
      <input ref={entrada} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={alElegir} />
      <div className="min-w-0">
        <h1 className="rotulo truncate text-4xl">{usuario.nombre_completo}</h1>
        <p className="truncate text-gris">
          {ROLES[usuario.rol]} · {usuario.email}
        </p>
        <div className="perfil-acciones mt-1.5 flex gap-4 text-sm font-bold">
          <button type="button" onClick={() => entrada.current?.click()} disabled={subiendo} className="text-iris">
            {tieneFoto ? "Cambiar foto" : "Agregar foto"}
          </button>
          {usuario.foto_propia && (
            <button
              type="button"
              disabled={subiendo}
              className="text-alto"
              onClick={() => cambiar(() => api("auth/yo/foto/", { metodo: "DELETE" }))}
            >
              Quitar foto
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-1 text-sm font-semibold text-alto">
            {error}
          </p>
        )}
      </div>
    </Aparecer>
  );
}

/** Fila de una lista agrupada: ícono en un cuadro de color, texto y valor (como Ajustes de iPhone). */
function Fila({
  Icono,
  color,
  texto,
  valor,
}: {
  Icono: typeof Mail;
  color: string;
  texto: string;
  valor?: React.ReactNode;
}) {
  return (
    <>
      <span className={`icono-fila ${color}`}>
        <Icono className="size-[18px]" strokeWidth={2.2} aria-hidden />
      </span>
      <span className="fila-texto">{texto}</span>
      {valor !== undefined && <span className="fila-valor">{valor}</span>}
    </>
  );
}

function Cuenta({ usuario }: { usuario: Usuario }) {
  const desde = new Date(usuario.date_joined).toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  return (
    <section aria-label="Cuenta" className="flex flex-col gap-2">
      <h2 className="seccion-titulo">Cuenta</h2>
      <ul className="lista hoja">
        <li className="fila">
          <Fila Icono={Mail} color="bg-iris" texto="Correo" valor={usuario.email} />
        </li>
        <li className="fila">
          <Fila Icono={BadgeCheck} color="bg-coral" texto="Tipo de cuenta" valor={ROLES[usuario.rol]} />
        </li>
        <li className="fila">
          <Fila Icono={CalendarDays} color="bg-exito" texto="Miembro desde" valor={desde} />
        </li>
      </ul>
    </section>
  );
}

function DatosPersonales({ usuario }: { usuario: Usuario }) {
  const { recargar } = useSesion();
  const [nombre, setNombre] = useState(usuario.nombre_completo);
  const [telefono, setTelefono] = useState(usuario.telefono);
  const [error, setError] = useState<ApiError | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const cambio = nombre !== usuario.nombre_completo || telefono !== usuario.telefono;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    setListo(false);
    try {
      await api("auth/yo/", { metodo: "PATCH", datos: { nombre_completo: nombre, telefono } });
      await recargar();
      setListo(true);
      vibrar("exito");
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal."));
      vibrar("error");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={guardar} className="hoja tarjeta-form flex flex-col gap-4 p-5 sm:p-6">
      <h2 className="seccion-titulo">Mis datos</h2>
      <div className="grupo">
        <Campo
          etiqueta="Nombre completo"
          autoComplete="name"
          value={nombre}
          onChange={(e) => {
            setNombre(e.target.value);
            setListo(false);
          }}
          error={error?.campo("nombre_completo")}
        />
        <Campo
          etiqueta="Teléfono"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          value={telefono}
          onChange={(e) => {
            setTelefono(e.target.value);
            setListo(false);
          }}
          error={error?.campo("telefono")}
        />
      </div>
      {listo && <Aviso tipo="exito">Datos guardados.</Aviso>}
      {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
      <Boton type="submit" className="self-start" cargando={enviando} disabled={!cambio}>
        Guardar cambios
      </Boton>
    </form>
  );
}

/** Seguridad: la fila "Cambiar contraseña" se despliega con el formulario. */
function Seguridad() {
  const id = useId();
  const [abierto, setAbierto] = useState(false);
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    setListo(false);
    try {
      await api("auth/password/cambiar/", {
        metodo: "POST",
        datos: { password_actual: actual, password_nueva: nueva },
      });
      setActual("");
      setNueva("");
      setListo(true);
      setAbierto(false);
      vibrar("exito");
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal."));
      vibrar("error");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-label="Seguridad" className="flex flex-col gap-2">
      <h2 className="seccion-titulo">Seguridad</h2>
      <div className="lista hoja">
        <button
          type="button"
          className="fila fila-tocable w-full"
          aria-expanded={abierto}
          aria-controls={id}
          onClick={() => {
            setAbierto(!abierto);
            setListo(false);
          }}
        >
          <Fila
            Icono={KeyRound}
            color="bg-tinta"
            texto="Cambiar contraseña"
            valor={
              <ChevronRight
                className={`size-5 text-gris-2 transition-transform duration-200 ${abierto ? "rotate-90" : ""}`}
                aria-hidden
              />
            }
          />
        </button>
        <AnimatePresence initial={false}>
          {abierto && (
            <motion.form
              id={id}
              onSubmit={guardar}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: SALIDA }}
              className="overflow-hidden"
            >
              <div className="flex flex-col gap-4 border-t border-borde px-4 pt-4 pb-5">
                <Campo
                  etiqueta="Contraseña actual"
                  type="password"
                  autoComplete="current-password"
                  value={actual}
                  onChange={(e) => setActual(e.target.value)}
                  error={error?.campo("password_actual")}
                />
                <Campo
                  etiqueta="Contraseña nueva"
                  type="password"
                  autoComplete="new-password"
                  value={nueva}
                  onChange={(e) => setNueva(e.target.value)}
                  error={error?.campo("password_nueva")}
                  ayuda="Al menos 8 caracteres; que no sea solo números."
                />
                {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
                <Boton type="submit" cargando={enviando} disabled={!actual || !nueva}>
                  Cambiar contraseña
                </Boton>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
      {listo && <Aviso tipo="exito">Contraseña actualizada.</Aviso>}
    </section>
  );
}

/** Los lugares que el cliente guardó al pedir (Casa, Trabajo…). Aquí se borran. */
function MisLugares() {
  const lugares = useConsulta<LugarGuardado[]>("lugares/");
  const [borrar, setBorrar] = useState<LugarGuardado | null>(null);
  const lista = lugares.datos ?? [];

  return (
    <section aria-label="Mis lugares" className="flex flex-col gap-2">
      <h2 className="seccion-titulo">Mis lugares</h2>
      {lugares.cargando ? (
        <div className="lista hoja">
          <div className="fila">
            <span className="fila-texto text-gris">Cargando…</span>
          </div>
        </div>
      ) : !lista.length ? (
        <p className="px-1 text-sm text-gris">
          Al pedir un envío, toca «Guardar este lugar» para elegirlo después con un toque.
        </p>
      ) : (
        <ul className="lista hoja">
          {lista.map((l) => {
            const Icono = iconoLugar(l.nombre);
            return (
              <li key={l.id} className="fila">
                <span className="icono-fila bg-iris">
                  <Icono className="size-[18px]" strokeWidth={2.2} aria-hidden />
                </span>
                <span className="fila-texto min-w-0">
                  <span className="block truncate">{l.nombre}</span>
                  <span className="block truncate text-sm font-normal text-gris">
                    {[l.direccion, l.zona].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setBorrar(l)}
                  className="btn btn-quieto btn-redondo shrink-0 text-gris"
                  aria-label={`Borrar ${l.nombre}`}
                >
                  <Trash2 className="size-5" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Dialogo
        abierto={!!borrar}
        onCerrar={() => setBorrar(null)}
        titulo={`¿Borrar «${borrar?.nombre ?? ""}»?`}
        texto="Ya no aparecerá al pedir un envío. Tus pedidos no cambian."
        confirmar="Borrar"
        peligro
        onConfirmar={async () => {
          if (!borrar) return;
          await api(`lugares/${borrar.id}/`, { metodo: "DELETE" });
          lugares.setDatos(lista.filter((l) => l.id !== borrar.id));
        }}
      />
    </section>
  );
}

/** Ayuda, términos y privacidad: siempre a mano, como en las apps del teléfono. */
const TEMAS: { valor: Tema; texto: string }[] = [
  { valor: "auto", texto: "Automática" },
  { valor: "claro", texto: "Clara" },
  { valor: "oscuro", texto: "Oscura" },
];

/** Apariencia: clara, oscura o la del teléfono. Se guarda en este teléfono o navegador. */
function Apariencia() {
  const tema = useTema();
  return (
    <section aria-label="Apariencia" className="flex flex-col gap-2">
      <h2 className="seccion-titulo">Apariencia</h2>
      <Pestanas etiqueta="Apariencia de la app" opciones={TEMAS} valor={tema} onCambio={guardarTema} className="" />
      <p className="px-1 text-sm text-gris">
        {tema === "auto" ? "Cambia sola cuando el teléfono cambia entre claro y oscuro." : "Se guarda en este dispositivo."}
      </p>
    </section>
  );
}

function Informacion() {
  const filas = [
    { href: "/ayuda", Icono: LifeBuoy, color: "bg-coral", texto: "Ayuda y contacto" },
    { href: "/terminos", Icono: FileText, color: "bg-tinta", texto: "Términos de uso" },
    { href: "/privacidad", Icono: ShieldCheck, color: "bg-exito", texto: "Privacidad" },
  ];
  return (
    <section aria-label="Ayuda" className="flex flex-col gap-2">
      <h2 className="seccion-titulo">Ayuda</h2>
      <ul className="lista hoja">
        {filas.map(({ href, Icono, color, texto }) => (
          <li key={href}>
            <Link href={href} className="fila fila-tocable w-full">
              <Fila Icono={Icono} color={color} texto={texto} valor={<ChevronRight className="size-5 text-gris-2" aria-hidden />} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Perfil() {
  const { usuario, salir } = useSesion();
  if (!usuario) return null;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <Cabecera usuario={usuario} />
      <Cuenta usuario={usuario} />
      <DatosPersonales usuario={usuario} />
      {usuario.rol === "cliente" && <MisLugares />}
      <Seguridad />
      <Apariencia />
      <Informacion />
      <div className="lista hoja">
        <button type="button" className="fila fila-tocable w-full text-alto" onClick={salir}>
          <Fila Icono={LogOut} color="bg-alto" texto="Cerrar sesión" />
        </button>
      </div>
      <p className="pb-2 text-center text-sm text-gris-2">Toma y Va · Envíos en Zongolica</p>
    </div>
  );
}
