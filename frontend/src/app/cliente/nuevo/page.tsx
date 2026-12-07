"use client";

import { ArrowLeft, ArrowRight, Check, MapPin } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { ICONO_TIPO } from "@/componentes/iconos";
import { MapaPedido, SelectorPunto } from "@/componentes/mapas";
import { Ruta, Titular } from "@/componentes/pedido";
import { Aviso, Boton, Campo, Cargando, SALIDA } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { TIPOS } from "@/lib/estados";
import { formatoDinero } from "@/lib/formato";
import { useConsulta } from "@/lib/ganchos";
import { dentroDeZona, sugerirDireccion } from "@/lib/geo";
import type { Configuracion, Pedido, Punto } from "@/lib/tipos";

interface Lugar {
  punto: Punto | null;
  direccion: string;
  zona: string;
  referencias: string;
}

const VACIO: Lugar = { punto: null, direccion: "", zona: "", referencias: "" };
const PASOS = ["Recoger", "Entregar", "Paquete"] as const;
const DESCRIPCION_TIPO = {
  envio: "Mandas algo desde el punto A al punto B",
  recoleccion: "El repartidor recoge algo en A y te lo lleva a B",
} as const;

function useSugerencia(setLugar: (f: (l: Lugar) => Lugar) => void) {
  const [sugerido, setSugerido] = useState(false);
  const espera = useRef<number | undefined>(undefined);
  const control = useRef<AbortController | null>(null);

  const alCambiar = useCallback(
    (p: Punto) => {
      setLugar((l) => ({ ...l, punto: p }));
      // Sugerencia de calle y colonia cuando el pin se queda quieto (Nominatim: máx. 1 consulta/s).
      window.clearTimeout(espera.current);
      control.current?.abort();
      espera.current = window.setTimeout(async () => {
        control.current = new AbortController();
        const s = await sugerirDireccion(p, control.current.signal);
        if (!s) return;
        setLugar((l) => {
          const nuevo = { ...l };
          if (!l.direccion && s.direccion) nuevo.direccion = s.direccion;
          if (!l.zona && s.zona) nuevo.zona = s.zona;
          if (nuevo.direccion !== l.direccion || nuevo.zona !== l.zona) setSugerido(true);
          return nuevo;
        });
      }, 1200);
    },
    [setLugar],
  );

  useEffect(() => () => window.clearTimeout(espera.current), []);
  return { alCambiar, sugerido };
}

function CamposLugar({
  zona,
  lugar,
  setLugar,
  sugerido,
  errores,
}: {
  zona: Configuracion;
  lugar: Lugar;
  setLugar: (f: (l: Lugar) => Lugar) => void;
  sugerido: boolean;
  errores: { punto?: string; direccion?: string; zona?: string; referencias?: string };
}) {
  const fuera = lugar.punto && !dentroDeZona(zona, lugar.punto);
  return (
    <div className="flex flex-col gap-4">
      {!lugar.punto ? (
        <p className="flex items-center gap-2 text-gris">
          <MapPin className="size-5 text-iris" aria-hidden /> Toca el mapa o usa tu ubicación. Puedes arrastrar el pin.
        </p>
      ) : (
        !fuera && (
          <p className="flex items-center gap-2 font-bold text-iris">
            <Check className="size-5" strokeWidth={3} aria-hidden /> Punto marcado dentro de la zona
          </p>
        )
      )}
      {fuera && <Aviso tipo="error">Ese punto está fuera de la zona de servicio. Elige uno dentro del círculo punteado.</Aviso>}
      {errores.punto && <Aviso tipo="error">{errores.punto}</Aviso>}
      <Campo
        etiqueta="Calle y número"
        value={lugar.direccion}
        maxLength={255}
        onChange={(e) => setLugar((l) => ({ ...l, direccion: e.target.value }))}
        error={errores.direccion}
        ayuda={sugerido ? "Sugerido por el mapa; corrígelo si hace falta." : undefined}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Colonia (opcional)"
          value={lugar.zona}
          maxLength={120}
          onChange={(e) => setLugar((l) => ({ ...l, zona: e.target.value }))}
          error={errores.zona}
        />
        <Campo
          etiqueta="Referencias (opcional)"
          placeholder="Portón verde, junto a la tienda"
          value={lugar.referencias}
          maxLength={255}
          onChange={(e) => setLugar((l) => ({ ...l, referencias: e.target.value }))}
          error={errores.referencias}
        />
      </div>
    </div>
  );
}

export default function NuevoPedido() {
  const router = useRouter();
  const config = useConsulta<Configuracion>("configuracion/");
  const [paso, setPaso] = useState(0);
  const [origen, setOrigen] = useState<Lugar>(VACIO);
  const [destino, setDestino] = useState<Lugar>(VACIO);
  // Atajo desde el inicio del cliente: /cliente/nuevo?tipo=recoleccion (la pantalla solo se pinta en el navegador).
  const [tipo, setTipo] = useState<"envio" | "recoleccion">(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tipo") === "recoleccion"
      ? "recoleccion"
      : "envio",
  );
  const [descripcion, setDescripcion] = useState("");
  const [local, setLocal] = useState<string | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [enviando, setEnviando] = useState(false);
  const titulo = useRef<HTMLDivElement>(null);

  const setO = useCallback((f: (l: Lugar) => Lugar) => setOrigen(f), []);
  const setD = useCallback((f: (l: Lugar) => Lugar) => setDestino(f), []);

  const sugOrigen = useSugerencia(setO);
  const sugDestino = useSugerencia(setD);

  // Al cambiar de paso el foco va al titular (lectores de pantalla); no en la primera carga.
  const montado = useRef(false);
  useEffect(() => {
    if (montado.current) titulo.current?.focus();
    montado.current = true;
  }, [paso]);

  if (config.cargando) return <Cargando />;
  if (!config.datos) return <Aviso tipo="error">{config.error?.message ?? "No se pudo cargar la configuración."}</Aviso>;
  const zona = config.datos;
  const sinTarifa = Number(zona.tarifa_servicio) <= 0;

  function validarLugar(l: Lugar): string | null {
    if (!l.punto) return "Marca el punto en el mapa.";
    if (!dentroDeZona(zona, l.punto)) return "El punto está fuera de la zona de servicio.";
    if (!l.direccion.trim()) return "Escribe la calle y el número (o una descripción del lugar).";
    return null;
  }

  function siguiente() {
    const problema = paso === 0 ? validarLugar(origen) : paso === 1 ? validarLugar(destino) : null;
    setLocal(problema);
    if (!problema) setPaso(paso + 1);
  }

  async function registrar() {
    if (!descripcion.trim()) {
      setLocal("Describe brevemente qué se envía.");
      return;
    }
    setLocal(null);
    setError(null);
    setEnviando(true);
    try {
      const p = await api<Pedido>("pedidos/", {
        metodo: "POST",
        datos: {
          tipo,
          origen_lat: origen.punto!.lat,
          origen_lng: origen.punto!.lng,
          direccion_origen: origen.direccion.trim(),
          zona_origen: origen.zona.trim(),
          referencias_origen: origen.referencias.trim(),
          destino_lat: destino.punto!.lat,
          destino_lng: destino.punto!.lng,
          direccion_destino: destino.direccion.trim(),
          zona_destino: destino.zona.trim(),
          referencias_destino: destino.referencias.trim(),
          descripcion_paquete: descripcion.trim(),
        },
      });
      // Éxito silencioso: la pantalla del pedido ya lo muestra como "Pendiente" (guía §6).
      router.replace(`/pedido?id=${p.id}`);
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(0, "Algo salió mal.");
      setError(err);
      setEnviando(false);
      if (err.campo("origen") || err.campo("direccion_origen")) setPaso(0);
      else if (err.campo("destino") || err.campo("direccion_destino")) setPaso(1);
    }
  }

  const erroresDe = (p: "origen" | "destino") => ({
    punto: error?.campo(p),
    direccion: error?.campo(`direccion_${p}`),
    zona: error?.campo(`zona_${p}`),
    referencias: error?.campo(`referencias_${p}`),
  });

  const TITULARES = ["¿Dónde *recogemos*?", "¿Dónde *entregamos*?", "¿Qué *se envía*?"];

  return (
    <div className="-mx-4 -mt-6 lg:mx-0 lg:mt-0 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div className="relative h-[46dvh] min-h-72 lg:sticky lg:top-[88px] lg:h-[calc(100dvh-112px)]">
        {paso === 0 && (
          <SelectorPunto
            zona={zona}
            valor={origen.punto}
            onCambio={sugOrigen.alCambiar}
            letra="A"
            otro={destino.punto ? { punto: destino.punto, letra: "B" } : null}
            alto="100%"
            className="h-full lg:rounded-[var(--radius-tarjeta)]"
          />
        )}
        {paso === 1 && (
          <SelectorPunto
            zona={zona}
            valor={destino.punto}
            onCambio={sugDestino.alCambiar}
            letra="B"
            otro={origen.punto ? { punto: origen.punto, letra: "A" } : null}
            alto="100%"
            className="h-full lg:rounded-[var(--radius-tarjeta)]"
          />
        )}
        {paso === 2 && origen.punto && destino.punto && (
          <MapaPedido
            origen={origen.punto}
            destino={destino.punto}
            alto="100%"
            margen={[48, 72]}
            conHoja
            className="h-full lg:rounded-[var(--radius-tarjeta)]"
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start p-3">
          <Link
            href="/cliente"
            aria-label="Salir sin registrar"
            className="btn btn-redondo pointer-events-auto bg-superficie text-tinta shadow-flota"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
        </div>
      </div>

      <div className="relative z-10 -mt-7 flex flex-col gap-5 rounded-t-[var(--radius-hoja)] bg-superficie px-5 pt-3 lg:mt-0 lg:rounded-[var(--radius-tarjeta)] lg:px-8 lg:pt-8">
        <span aria-hidden className="mx-auto h-1 w-10 rounded-full bg-crema-2 lg:hidden" />
        <ol className="grid grid-cols-3 gap-1.5" aria-label="Pasos">
          {PASOS.map((nombre, i) => (
            <li key={nombre} aria-current={i === paso ? "step" : undefined} className="flex flex-col gap-2">
              <span className="h-1 overflow-hidden rounded-full bg-crema-2">
                <motion.span
                  className="block h-full origin-left rounded-full bg-iris"
                  initial={false}
                  animate={{ scaleX: i <= paso ? 1 : 0 }}
                  transition={{ duration: 0.3, ease: SALIDA }}
                />
              </span>
              <span className={`text-sm font-bold ${i === paso ? "text-tinta" : i < paso ? "text-iris" : "text-gris-2"}`}>
                <span className="num">{i + 1}</span> {nombre}
              </span>
            </li>
          ))}
        </ol>

        {sinTarifa && (
          <Aviso tipo="espera">Todavía no se pueden registrar envíos: falta definir la tarifa. Intenta más tarde.</Aviso>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={paso}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0, transition: { duration: 0.3, ease: SALIDA } }}
            exit={{ opacity: 0, x: -16, transition: { duration: 0.15 } }}
            className="flex flex-col gap-5"
          >
            <div ref={titulo} tabIndex={-1} className="outline-none">
              <Titular texto={TITULARES[paso]} />
            </div>

            {paso === 0 && (
              <CamposLugar zona={zona} lugar={origen} setLugar={setO} sugerido={sugOrigen.sugerido} errores={erroresDe("origen")} />
            )}
            {paso === 1 && (
              <CamposLugar zona={zona} lugar={destino} setLugar={setD} sugerido={sugDestino.sugerido} errores={erroresDe("destino")} />
            )}
            {paso === 2 && (
              <div className="flex flex-col gap-5">
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-lg font-extrabold">Elige el servicio</legend>
                  {(Object.keys(TIPOS) as (keyof typeof TIPOS)[]).map((t) => {
                    const Icono = ICONO_TIPO[t];
                    const elegido = tipo === t;
                    return (
                      <label
                        key={t}
                        className={`flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-3.5 transition-[border-color,background-color,scale] duration-150 active:scale-[0.99] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-iris ${
                          elegido ? "border-tinta bg-superficie" : "border-borde hover:border-borde-2"
                        }`}
                      >
                        <input type="radio" name="tipo" className="sr-only" checked={elegido} onChange={() => setTipo(t)} />
                        <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${t === "envio" ? "bg-coral text-tinta" : "bg-iris text-blanco"}`}>
                          <Icono />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-extrabold">{TIPOS[t]}</span>
                          <span className="block text-sm text-gris">{DESCRIPCION_TIPO[t]}</span>
                        </span>
                        <span className="num shrink-0 font-extrabold">{formatoDinero(zona.tarifa_servicio)}</span>
                      </label>
                    );
                  })}
                </fieldset>
                <Campo
                  etiqueta="Descripción del paquete"
                  multilinea
                  placeholder="Sobre con documentos, caja pequeña…"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  error={error?.campo("descripcion_paquete")}
                />
                <div className="flex flex-col gap-4 border-t border-borde pt-5">
                  <Ruta
                    desde={{ titulo: origen.direccion, detalle: origen.zona || undefined }}
                    hasta={{ titulo: destino.direccion, detalle: destino.zona || undefined }}
                  />
                  <div className="flex items-end justify-between gap-3">
                    <p className="text-gris">Pagas en efectivo al recibir</p>
                    <p className="num text-4xl font-bold">{formatoDinero(zona.tarifa_servicio)}</p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="sticky bottom-0 -mx-5 mt-1 flex flex-col gap-3 border-t border-borde bg-superficie/95 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:-mx-8 lg:rounded-b-[var(--radius-tarjeta)] lg:px-8 lg:pb-8">
          {(local || (error && !Object.keys(error.campos).length)) && (
            <Aviso tipo="error">
              {local ?? (error?.status === 409 && sinTarifa ? "Todavía no se puede registrar: falta la tarifa." : error?.message)}
            </Aviso>
          )}
          <div className="flex gap-2">
            {paso > 0 && (
              <Boton variante="secundario" tamano="grande" onClick={() => setPaso(paso - 1)} aria-label="Paso anterior">
                <ArrowLeft className="size-5" aria-hidden />
              </Boton>
            )}
            {paso < 2 ? (
              <Boton onClick={siguiente} tamano="grande" className="flex-1">
                Siguiente <ArrowRight className="size-5" aria-hidden />
              </Boton>
            ) : (
              <Boton onClick={registrar} tamano="grande" className="flex-1" cargando={enviando} disabled={sinTarifa}>
                Registrar envío
              </Boton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
