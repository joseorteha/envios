import {
  ArrowRight,
  Banknote,
  Bell,
  ChevronDown,
  MapPinned,
  Navigation,
  Package,
  PackageOpen,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

import { RedirigirConSesion } from "@/componentes/redirigir";
import { RutaViva } from "@/componentes/ruta-viva";
import { AlVer, Aparecer, Marca } from "@/componentes/ui";

const SERVICIOS = [
  {
    Icono: Package,
    titulo: "Envío",
    texto: "Mandas algo desde donde estás a otra dirección de la cabecera. El repartidor pasa por él y lo entrega.",
  },
  {
    Icono: PackageOpen,
    titulo: "Recolección",
    texto: "Necesitas algo que está en otro lugar. El repartidor lo recoge y te lo lleva a donde le indiques.",
  },
];

const PASOS = [
  {
    titulo: "Marca los dos puntos",
    texto: "Elige en el mapa dónde se recoge y dónde se entrega. Puedes usar tu ubicación actual y agregar referencias.",
  },
  {
    titulo: "Un repartidor lo acepta",
    texto: "Tu solicitud llega a los repartidores activos. El primero que la acepta se encarga y te avisamos al momento.",
  },
  {
    titulo: "Sigue el recorrido",
    texto: "Ves en el mapa por dónde va mientras el repartidor tenga la app abierta, y cada cambio de estado te llega como aviso.",
  },
  {
    titulo: "Paga al recibir",
    texto: "Le pagas en efectivo al repartidor la tarifa que viste antes de confirmar. Sin tarjetas ni pagos en línea.",
  },
];

const VENTAJAS = [
  { Icono: ReceiptText, titulo: "Tarifa fija", texto: "Siempre ves el precio antes de confirmar. No cambia por distancia ni por hora." },
  { Icono: Navigation, titulo: "Seguimiento en el mapa", texto: "La ruta por las calles y la posición del repartidor mientras lleva tu paquete." },
  { Icono: Bell, titulo: "Avisos en la app", texto: "Cuando lo aceptan, cuando lo recogen y cuando va en camino." },
  { Icono: ShieldCheck, titulo: "Repartidores aprobados", texto: "Cada cuenta de repartidor la revisa y activa el administrador del servicio." },
  { Icono: Banknote, titulo: "Pago en efectivo", texto: "Directo al repartidor al recibir. Él confirma el cobro en la app." },
  { Icono: MapPinned, titulo: "Servicio local", texto: "Funciona dentro de la cabecera municipal de Zongolica, en la zona que marca el mapa." },
];

const PREGUNTAS = [
  {
    p: "¿En qué zona funciona?",
    r: "En la cabecera municipal de Zongolica, Veracruz. Al marcar los puntos, el mapa muestra la zona de servicio y te avisa si un punto queda fuera.",
  },
  {
    p: "¿Cuánto cuesta?",
    r: "Una tarifa fija por servicio que define el administrador. La ves en el resumen antes de registrar el envío.",
  },
  {
    p: "¿Cómo pago?",
    r: "En efectivo, directo al repartidor cuando recibe o entrega el paquete. La plataforma no cobra con tarjeta.",
  },
  {
    p: "¿Puedo cancelar un pedido?",
    r: "Sí, mientras el repartidor todavía no sale a recogerlo. Solo tienes que indicar el motivo.",
  },
  {
    p: "¿Cómo me registro como repartidor?",
    r: "Crea tu cuenta eligiendo “Repartidor”. El administrador la revisa y, cuando la aprueba, ya puedes ver y aceptar solicitudes.",
  },
];

function Pedir() {
  return (
    <div className="hoja flex flex-col gap-4 p-5 shadow-flota sm:p-6">
      <p className="text-lg font-extrabold">¿Qué movemos hoy?</p>
      <div className="relative flex flex-col gap-2">
        <span aria-hidden className="absolute top-7 bottom-7 left-[1.4rem] w-0.5 bg-tinta" />
        <Link href="/registro" className="relative flex min-h-14 items-center gap-4 rounded-[var(--radius-control)] bg-crema px-4 font-semibold text-gris transition-colors hover:bg-crema-2">
          <span aria-hidden className="size-3 shrink-0 rounded-[3px] bg-tinta" />
          Lugar de recolección
        </Link>
        <Link href="/registro" className="relative flex min-h-14 items-center gap-4 rounded-[var(--radius-control)] bg-crema px-4 font-semibold text-gris transition-colors hover:bg-crema-2">
          <span aria-hidden className="size-3 shrink-0 rounded-full border-2 border-tinta bg-coral" />
          Lugar de entrega
        </Link>
      </div>
      <Link href="/registro" className="btn btn-primario btn-grande">
        Crear cuenta y pedir
      </Link>
      <p className="text-center text-sm text-gris">
        ¿Ya tienes cuenta?{" "}
        <Link href="/entrar" className="enlace">
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}

export default function Inicio() {
  return (
    <main className="min-h-dvh overflow-x-clip">
      <RedirigirConSesion />
      <header className="sticky top-0 z-50 border-b border-borde bg-fondo/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
          <Marca />
          <nav className="flex items-center gap-1" aria-label="Cuenta">
            <a href="#como-funciona" className="btn btn-quieto btn-compacto hidden sm:inline-flex">
              Cómo funciona
            </a>
            <a href="#repartir" className="btn btn-quieto btn-compacto hidden sm:inline-flex">
              Repartir
            </a>
            <Link href="/entrar" className="btn btn-quieto btn-compacto">
              Entrar
            </Link>
            <Link href="/registro" className="btn btn-primario btn-compacto">
              Registrarme
            </Link>
          </nav>
        </div>
      </header>

      {/* Portada: como en las apps de viaje, el formulario de pedido es lo primero. */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-10 pb-16 lg:grid-cols-[1fr_1.05fr] lg:pt-16 lg:pb-24">
        <Aparecer className="flex flex-col gap-6">
          <p className="inline-flex w-fit items-center gap-2 rounded-full bg-coral-suave px-3 py-1.5 text-sm font-bold text-coral-tinta">
            <MapPinned className="size-4" aria-hidden />
            Cabecera municipal de Zongolica
          </p>
          <h1 className="rotulo text-[3.2rem] sm:text-6xl lg:text-7xl">
            Envía y recoge paquetes <span className="text-iris">sin salir de casa.</span>
          </h1>
          <p className="max-w-lg text-lg text-gris">
            Pide un repartidor local, sigue el recorrido en el mapa y paga en efectivo cuando tu paquete llega.
          </p>
          <div className="max-w-md">
            <Pedir />
          </div>
        </Aparecer>

        <Aparecer retraso={0.1} className="relative">
          <div className="overflow-hidden rounded-[28px] border border-borde">
            <RutaViva className="block h-auto w-full" />
          </div>
          {/* Tarjetas flotantes: así se ve el seguimiento dentro de la app. */}
          <div className="absolute -bottom-6 left-4 right-4 flex items-center gap-3 rounded-2xl bg-superficie p-4 shadow-flota sm:left-auto sm:w-80">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-iris text-blanco">
              <Navigation className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-extrabold">Va en camino a tu entrega</p>
              <p className="text-sm text-gris">Sigue al repartidor en el mapa</p>
            </div>
          </div>
          <div className="absolute top-4 left-4 hidden items-center gap-2 rounded-full bg-tinta px-3.5 py-2 text-sm font-bold text-blanco sm:flex">
            <Banknote className="size-4" aria-hidden />
            Pagas en efectivo al recibir
          </div>
        </Aparecer>
      </section>

      {/* Servicios */}
      <section className="border-t border-borde bg-superficie">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <AlVer className="mb-8 max-w-2xl">
            <h2 className="rotulo text-4xl sm:text-5xl">Dos servicios, una sola tarifa</h2>
            <p className="mt-3 text-lg text-gris">Elige el que necesites al registrar tu pedido. El precio es el mismo.</p>
          </AlVer>
          <div className="grid gap-4 md:grid-cols-2">
            {SERVICIOS.map(({ Icono, titulo, texto }, i) => (
              <AlVer key={titulo} retraso={i * 0.06} className="flex gap-5 rounded-[var(--radius-tarjeta)] bg-crema p-6 sm:p-8">
                <span className={`flex size-14 shrink-0 items-center justify-center rounded-2xl ${i === 0 ? "bg-coral text-tinta" : "bg-iris text-blanco"}`}>
                  <Icono className="size-7" aria-hidden />
                </span>
                <div>
                  <h3 className="text-2xl font-extrabold">{titulo}</h3>
                  <p className="mt-2 text-gris">{texto}</p>
                </div>
              </AlVer>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 lg:py-20">
        <AlVer className="mb-10 max-w-2xl">
          <h2 className="rotulo text-4xl sm:text-5xl">Así funciona</h2>
          <p className="mt-3 text-lg text-gris">De la solicitud a la entrega, en cuatro pasos.</p>
        </AlVer>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PASOS.map(({ titulo, texto }, i) => (
            <AlVer as="li" key={titulo} retraso={i * 0.06} className="hoja flex flex-col gap-3 p-6">
              <span className="num flex size-10 items-center justify-center rounded-full bg-tinta text-lg font-bold text-blanco">{i + 1}</span>
              <h3 className="text-lg font-extrabold">{titulo}</h3>
              <p className="text-gris">{texto}</p>
            </AlVer>
          ))}
        </ol>
      </section>

      {/* Ventajas */}
      <section className="border-y border-borde bg-superficie">
        <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
          <AlVer className="mb-10 max-w-2xl">
            <h2 className="rotulo text-4xl sm:text-5xl">Pensado para la cabecera</h2>
            <p className="mt-3 text-lg text-gris">Lo necesario para mandar algo con confianza, sin complicaciones.</p>
          </AlVer>
          <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {VENTAJAS.map(({ Icono, titulo, texto }, i) => (
              <AlVer as="li" key={titulo} retraso={i * 0.04} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-iris-suave text-iris">
                  <Icono className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-extrabold">{titulo}</h3>
                  <p className="mt-1 text-gris">{texto}</p>
                </div>
              </AlVer>
            ))}
          </ul>
        </div>
      </section>

      {/* Repartidores */}
      <section id="repartir" className="scroll-mt-20 px-5 py-16 lg:py-20">
        <AlVer className="mx-auto grid max-w-6xl items-center gap-8 overflow-hidden rounded-[28px] bg-tinta p-8 text-blanco sm:p-12 lg:grid-cols-[1.3fr_1fr]">
          <div className="flex flex-col gap-4">
            <h2 className="rotulo text-4xl sm:text-5xl">Reparte con Toma y Va</h2>
            <p className="max-w-xl text-lg text-blanco/80">
              Ve las solicitudes cerca de ti, acepta las que te convengan y cobra en efectivo al entregar. Tú decides cuándo
              conectarte.
            </p>
            <ul className="flex flex-col gap-2 text-blanco/90">
              <li className="flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-full bg-coral" /> Solo ves la zona aproximada hasta que aceptas
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-full bg-coral" /> Navegación al punto con un toque
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-full bg-coral" /> Tu cuenta se activa cuando el administrador la aprueba
              </li>
            </ul>
          </div>
          <div className="flex flex-col gap-3 lg:items-end">
            <Link href="/registro?rol=repartidor" className="btn btn-marca btn-grande w-full lg:w-auto">
              Quiero repartir <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
        </AlVer>
      </section>

      {/* Preguntas frecuentes */}
      <section className="mx-auto max-w-3xl px-5 pb-20">
        <AlVer className="mb-6">
          <h2 className="rotulo text-4xl sm:text-5xl">Preguntas frecuentes</h2>
        </AlVer>
        <div className="hoja divide-y divide-borde">
          {PREGUNTAS.map(({ p, r }) => (
            <details key={p} className="group px-5 py-1 sm:px-6">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-bold [&::-webkit-details-marker]:hidden">
                {p}
                <ChevronDown className="size-5 shrink-0 text-gris transition-transform duration-200 group-open:rotate-180" aria-hidden />
              </summary>
              <p className="pb-5 text-gris">{r}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-borde bg-superficie">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <Marca />
            <p className="text-sm text-gris">Envíos y recolección en la cabecera municipal de Zongolica, Veracruz.</p>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold" aria-label="Pie de página">
            <Link href="/entrar" className="hover:text-iris">
              Iniciar sesión
            </Link>
            <Link href="/registro" className="hover:text-iris">
              Crear cuenta
            </Link>
            <Link href="/registro?rol=repartidor" className="hover:text-iris">
              Ser repartidor
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
