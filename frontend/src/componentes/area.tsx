"use client";

import {
  ArrowLeft,
  Bell,
  ChevronLeft,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  PackagePlus,
  ScrollText,
  Settings,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/lib/api";
import { avisarCambioPedido, EVENTO_AVISOS, useEvento } from "@/lib/eventos";
import { useDesplazado, useIntervalo } from "@/lib/ganchos";
import {
  avisoSistema,
  type DestinoAviso,
  hayAvisosSistema,
  leerNativo,
  limpiarAvisosSistema,
  pushRegistrado,
  registrarPush,
  useAbrirDesdeAviso,
  useAbrirDesdePush,
  vibrar,
} from "@/lib/nativo";
import { INICIO_POR_ROL, useSesion } from "@/lib/sesion";
import type { Notificacion, Pagina, Rol, TipoNotificacion } from "@/lib/tipos";

import { useAvisar } from "./avisos";
import { Ilustracion } from "./ilustraciones";
import { precargarMapas } from "./mapas";
import { enlaceAviso, tipoAviso } from "./tipos-aviso";
import { Aparecer, Avatar, Aviso, Boton, Cargando, Marca, PuntoVivo, RESORTE } from "./ui";

const NAV: Record<Rol, { href: string; texto: string; corto: string; Icono: LucideIcon }[]> = {
  cliente: [
    { href: "/cliente", texto: "Mis pedidos", corto: "Pedidos", Icono: Package },
    { href: "/cliente/nuevo", texto: "Nuevo envío", corto: "Enviar", Icono: PackagePlus },
  ],
  repartidor: [
    { href: "/repartidor", texto: "Disponibles", corto: "Disponibles", Icono: ClipboardList },
    { href: "/repartidor/entregas", texto: "Mis entregas", corto: "Entregas", Icono: Truck },
  ],
  administrador: [
    { href: "/admin", texto: "Resumen", corto: "Resumen", Icono: LayoutDashboard },
    { href: "/admin/pedidos", texto: "Pedidos", corto: "Pedidos", Icono: Package },
    { href: "/admin/usuarios", texto: "Usuarios", corto: "Usuarios", Icono: Users },
    { href: "/admin/pagos", texto: "Pagos", corto: "Pagos", Icono: Wallet },
    { href: "/admin/configuracion", texto: "Tarifa y zona", corto: "Tarifa", Icono: Settings },
    { href: "/admin/bitacora", texto: "Bitácora", corto: "Bitácora", Icono: ScrollText },
  ],
};

/** Pantallas de una sola tarea: sin barra inferior para que la acción del pie tenga el espacio. */
const ENFOCADAS = ["/pedido", "/cliente/nuevo"];
const esEnfocada = (ruta: string) => ENFOCADAS.some((r) => ruta === r || ruta.startsWith(`${r}/`));

/**
 * Título grande de la pantalla (el h1 de `.vista`). Cuando se va bajo la barra superior, la barra
 * lo muestra: pequeño y centrado en la app de iPhone; a la izquierda, junto a la flecha, en la de
 * Android (barra de Material 3). En la web no se ve (globals.css).
 *
 * Next deja en la página, ocultas, las pantallas ya visitadas (cacheComponents): por eso el h1 se
 * busca en el `.vista` hermano de esta barra y no en todo el documento.
 */
function useTituloEnBarra(barra: React.RefObject<HTMLElement | null>) {
  const pathname = usePathname();
  const [estado, setEstado] = useState({ ruta: "", texto: "", visible: false });
  useEffect(() => {
    let cuadro = 0;
    // Se busca el h1 en cada revisión: algunas pantallas lo cambian al terminar de cargar.
    const revisar = () => {
      cuadro = 0;
      const vista = barra.current?.nextElementSibling;
      const h1 = vista?.matches(".vista") ? vista.querySelector<HTMLElement>("h1") : null;
      const alto = barra.current?.getBoundingClientRect().height ?? 64;
      const visible = !!h1 && h1.getBoundingClientRect().bottom < alto;
      const texto = h1?.textContent?.trim() ?? "";
      setEstado((e) =>
        e.ruta === pathname && e.visible === visible && e.texto === texto ? e : { ruta: pathname, texto, visible },
      );
    };
    const pedir = () => {
      if (!cuadro) cuadro = requestAnimationFrame(revisar);
    };
    window.addEventListener("scroll", pedir, { passive: true });
    pedir();
    return () => {
      window.removeEventListener("scroll", pedir);
      cancelAnimationFrame(cuadro);
    };
  }, [pathname, barra]);
  return estado.ruta === pathname ? estado : { texto: "", visible: false };
}

function Campana() {
  const [total, setTotal] = useState(0);
  const pathname = usePathname();
  const avisar = useAvisar();
  // La notificación más nueva ya vista: las que lleguen después salen como aviso flotante.
  const ultimaVista = useRef<number | null>(null);

  const consultar = () =>
    api<{ total: number }>("notificaciones/sin-leer/")
      .then((r) => setTotal(r.total))
      .catch(() => undefined);

  const leer = (id: number) =>
    api(`notificaciones/${id}/leer/`, { metodo: "POST" })
      .then(consultar)
      .catch(() => undefined);

  const revisarNuevas = () => {
    // Con la app en segundo plano, por la conexión nativa (Android frena la del navegador interno).
    const fondo = document.visibilityState === "hidden" && hayAvisosSistema();
    return (fondo ? leerNativo : api)<Pagina<Notificacion>>("notificaciones/")
      .then((p) => {
        const nuevas = p.results.filter((n) => ultimaVista.current !== null && n.id > ultimaVista.current && !n.leida);
        if (p.results.length) ultimaVista.current = Math.max(ultimaVista.current ?? 0, ...p.results.map((n) => n.id));
        else if (ultimaVista.current === null) ultimaVista.current = 0;
        if (!nuevas.length) return;
        // App en segundo plano (navegando con Waze, en otra app…): el aviso va a la barra del teléfono.
        // Si el teléfono recibe push, ya llegó por ahí: no se repite.
        if (fondo) {
          if (pushRegistrado()) return;
          for (const n of nuevas.slice(0, 3)) {
            avisoSistema({ titulo: tipoAviso(n).titulo, texto: n.mensaje, destino: { href: enlaceAviso(n), id: n.id } });
          }
          return;
        }
        vibrar("ligero");
        const abierto = pathname === "/pedido" ? Number(new URLSearchParams(window.location.search).get("id")) : null;
        // Las más viejas primero, para que la última quede arriba.
        for (const n of nuevas.reverse().slice(-3)) {
          // Si su pedido está abierto, se actualiza en ese momento y no hace falta el aviso.
          if (n.pedido_id) avisarCambioPedido(n.pedido_id);
          if (n.pedido_id && n.pedido_id === abierto) {
            leer(n.id);
            continue;
          }
          avisar({
            titulo: tipoAviso(n).titulo,
            texto: n.mensaje,
            tipo: n.tipo,
            href: enlaceAviso(n),
            alTocar: () => leer(n.id),
          });
        }
      })
      .catch(() => undefined);
  };

  // La lista de avisos marcó como leídos: la campana se pone al día sin esperar.
  useEvento(EVENTO_AVISOS, consultar);

  // En segundo plano la app sigue revisando cada 30 s mientras el teléfono la deja (siempre durante
  // una entrega, que mantiene la ubicación encendida). Al volver, los avisos de la barra se quitan.
  const revisar = useRef(revisarNuevas);
  useEffect(() => {
    revisar.current = revisarNuevas;
  });
  useEffect(() => {
    if (!hayAvisosSistema()) return;
    let id = 0;
    const cambio = () => {
      window.clearInterval(id);
      // Con push, los avisos llegan solos aunque la app esté cerrada: no hace falta revisar.
      if (document.visibilityState === "hidden") {
        if (!pushRegistrado()) id = window.setInterval(() => revisar.current(), 30_000);
      } else limpiarAvisosSistema();
    };
    document.addEventListener("visibilitychange", cambio);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", cambio);
    };
  }, []);

  useEffect(() => {
    consultar();
  }, [pathname]);
  useEffect(() => {
    revisarNuevas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useIntervalo(() => {
    consultar();
    revisarNuevas();
  }, 15_000);

  const nombre = total === 1 ? "1 notificación sin leer" : `${total} notificaciones sin leer`;
  return (
    <Link
      href="/notificaciones"
      aria-label={total ? nombre : "Notificaciones"}
      aria-current={pathname === "/notificaciones" ? "page" : undefined}
      className="btn btn-secundario btn-redondo relative"
    >
      <Bell className="size-5" aria-hidden />
      {total > 0 && (
        <motion.span
          key={total}
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", duration: 0.3, bounce: 0.4 }}
          className="num absolute -top-1 -right-1 min-w-5 rounded-full bg-iris px-1 text-center text-xs leading-5 font-bold text-blanco"
        >
          {total > 99 ? "99+" : total}
        </motion.span>
      )}
    </Link>
  );
}

function useActivo(rol: Rol) {
  const pathname = usePathname();
  return (href: string) =>
    href === INICIO_POR_ROL[rol] ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function Encabezado({ rol }: { rol: Rol }) {
  const { usuario, salir } = useSesion();
  const activo = useActivo(rol);
  const desplazado = useDesplazado();
  const pathname = usePathname();
  const router = useRouter();
  const barra = useRef<HTMLElement>(null);
  const titulo = useTituloEnBarra(barra);
  // En la app, las pantallas que no son pestañas llevan botón de regreso (y en iPhone, el gesto de deslizar).
  const raiz = NAV[rol].some((n) => n.href === pathname) && !esEnfocada(pathname);
  const regresar = () => (window.history.length > 1 ? router.back() : router.replace(INICIO_POR_ROL[rol]));

  return (
    <header
      ref={barra}
      className="barra-superior"
      data-desplazado={desplazado || undefined}
      data-titulo-visible={titulo.visible || undefined}
      data-sin-barra={esEnfocada(pathname) || undefined}
      data-raiz={raiz || undefined}
    >
      <div className="barra-fila mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
        {!raiz && (
          <button type="button" onClick={regresar} className="barra-atras btn boton-barra" aria-label="Regresar">
            <ChevronLeft className="size-7 android-app:hidden" strokeWidth={2.25} aria-hidden />
            <ArrowLeft className="hidden size-6 android-app:block" aria-hidden />
          </button>
        )}
        <Link href={INICIO_POR_ROL[rol]} className="barra-marca mr-auto rounded-xl py-1" aria-label="Inicio">
          <Marca />
        </Link>
        <p className="barra-titulo" aria-hidden>
          {titulo.texto}
        </p>
        <nav aria-label="Secciones" className="hidden min-w-0 md:block">
          <ul className="flex gap-1 overflow-x-auto">
            {NAV[rol].map(({ href, texto }) => {
              const es = activo(href);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={es ? "page" : undefined}
                    className={`relative flex min-h-11 items-center rounded-xl px-3.5 font-bold transition-colors duration-150 ${
                      es ? "text-tinta" : "text-gris hover:text-tinta"
                    }`}
                  >
                    {es && (
                      <motion.span
                        layoutId="nav-escritorio"
                        transition={RESORTE}
                        className="absolute inset-0 rounded-xl bg-crema"
                        aria-hidden
                      />
                    )}
                    <span className="relative">{texto}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="barra-acciones ml-2 flex items-center gap-2">
          <Campana />
          <Link
            href="/perfil"
            className="flex items-center justify-center rounded-full transition-transform duration-150 active:scale-95"
            aria-label={`Mi perfil (${usuario?.nombre_completo ?? ""})`}
          >
            <Avatar nombre={usuario?.nombre_completo ?? ""} foto={usuario?.foto_url} />
          </Link>
          {/* Dentro de la app, cerrar sesión vive en Perfil, como en las apps del teléfono. */}
          <button
            type="button"
            onClick={salir}
            className="barra-salir btn btn-quieto btn-redondo text-gris"
            aria-label="Cerrar sesión"
          >
            <LogOut className="size-5" aria-hidden />
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * Barra de pestañas en celular, al alcance del pulgar. Su forma depende de la plataforma
 * (globals.css): cápsula de vidrio flotante en iPhone, barra de Material 3 en Android.
 */
function Dock({ rol }: { rol: Rol }) {
  const activo = useActivo(rol);
  const enlaces = NAV[rol];
  return (
    <nav aria-label="Secciones" className="barra-pestanas md:hidden">
      <ul className="barra-pestanas-lista" style={{ gridTemplateColumns: `repeat(${enlaces.length}, minmax(0, 1fr))` }}>
        {enlaces.map(({ href, corto, Icono }) => {
          const es = activo(href);
          return (
            <li key={href}>
              {/* replace: cambiar de pestaña no apila historial (el gesto y el botón "atrás" no vuelven a la pestaña anterior). */}
              <Link href={href} replace aria-current={es ? "page" : undefined} className="pestana">
                {es && <motion.span layoutId="dock" transition={RESORTE} className="pestana-fondo" aria-hidden />}
                <span className="pestana-icono">
                  <Icono className="size-[22px]" strokeWidth={es ? 2.4 : 2} aria-hidden />
                </span>
                <span className="pestana-texto">{corto}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function CuentaEnRevision() {
  const { recargar, salir, usuario } = useSesion();
  const [revisando, setRevisando] = useState(false);
  const desactivada = usuario?.estado_cuenta === "desactivada";
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10">
      <Marca />
      <Ilustracion tipo={desactivada ? "sin-senal" : "revision"} />
      <Aparecer className="flex flex-col gap-4">
        <p className="flex items-center gap-2 font-bold text-ambar">
          {!desactivada && <PuntoVivo color="bg-ambar" />}
          {desactivada ? "Cuenta desactivada" : "En revisión"}
        </p>
        <h1 className="rotulo text-[2.75rem]">
          {desactivada ? "Tu cuenta está desactivada" : "Ya casi puedes repartir"}
        </h1>
        <Aviso tipo="espera">
          {desactivada
            ? "Comunícate con el administrador del servicio para saber el motivo."
            : "El administrador revisa las cuentas de repartidor antes de activarlas. Cuando la apruebe podrás ver y aceptar solicitudes."}
        </Aviso>
      </Aparecer>
      <div className="flex flex-col gap-2">
        {!desactivada && (
          <Boton
            tamano="grande"
            cargando={revisando}
            onClick={async () => {
              setRevisando(true);
              await recargar();
              setRevisando(false);
            }}
          >
            Revisar de nuevo
          </Boton>
        )}
        <Boton variante="quieto" onClick={salir}>
          Cerrar sesión
        </Boton>
      </div>
    </main>
  );
}

/**
 * Zona con sesión iniciada. Si se indica `rol`, solo deja pasar ese rol
 * (los demás van a su propio inicio). El servidor vuelve a validar cada petición.
 */
export function Area({ rol, children }: { rol?: Rol; children: React.ReactNode }) {
  const { usuario, cargando, cerrada } = useSesion();
  const router = useRouter();
  const pathname = usePathname();

  const sinSesion = !cargando && !usuario;
  const otroRol = !!usuario && !!rol && usuario.rol !== rol;

  // Tocar un aviso de la barra del teléfono abre su pantalla y lo marca como leído.
  const abrirAviso = useCallback(
    ({ href, id }: DestinoAviso) => {
      router.push(href);
      api(`notificaciones/${id}/leer/`, { metodo: "POST" }).catch(() => undefined);
    },
    [router],
  );
  useAbrirDesdeAviso(abrirAviso);

  // Avisos push (Android con Firebase): el teléfono se registra para esta cuenta y tocar un aviso
  // abre su pantalla.
  const abrirPush = useCallback(
    ({ tipo, pedido_id }: { tipo: string; pedido_id: number | null }) =>
      router.push(enlaceAviso({ tipo: tipo as TipoNotificacion, pedido_id })),
    [router],
  );
  useAbrirDesdePush(abrirPush);
  const cuenta = usuario?.id;
  useEffect(() => {
    if (cuenta) registrarPush();
  }, [cuenta]);

  // Con la app ya abierta, se baja el código de los mapas en un momento libre.
  useEffect(() => {
    const t = window.setTimeout(precargarMapas, 1500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (sinSesion) {
      const aqui = window.location.pathname + window.location.search;
      router.replace(cerrada ? "/entrar" : `/entrar?siguiente=${encodeURIComponent(aqui)}`);
    } else if (otroRol) router.replace(INICIO_POR_ROL[usuario!.rol]);
  }, [sinSesion, otroRol, cerrada, router, usuario]);

  if (!usuario || otroRol) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Cargando />
      </div>
    );
  }
  if (usuario.estado_cuenta !== "activa") return <CuentaEnRevision />;

  const enfocada = esEnfocada(pathname);

  return (
    <>
      <Encabezado rol={usuario.rol} />
      <main className={`vista mx-auto w-full max-w-6xl px-4 pt-6 ${enfocada ? "pb-10" : "pb-36 md:pb-16"}`}>
        {/* Se vuelve a montar al cambiar de pantalla: en la app de iPhone entra deslizándose (globals.css). */}
        <div key={pathname} className="entrada-ios">
          {children}
        </div>
      </main>
      {!enfocada && <Dock rol={usuario.rol} />}
    </>
  );
}
