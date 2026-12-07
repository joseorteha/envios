"use client";

import { useState } from "react";

import { MapaZona } from "@/componentes/mapas";
import { Aviso, Boton, Campo, Cargando, Titulo } from "@/componentes/ui";
import { api, ApiError } from "@/lib/api";
import { formatoFechaHora } from "@/lib/formato";
import { useConsulta } from "@/lib/ganchos";
import type { Configuracion, Punto } from "@/lib/tipos";

export default function ConfiguracionServicio() {
  const config = useConsulta<Configuracion>("configuracion/");
  if (config.cargando) return <Cargando />;
  if (!config.datos) return <Aviso tipo="error">{config.error?.message}</Aviso>;
  return <Formulario inicial={config.datos} />;
}

function Formulario({ inicial }: { inicial: Configuracion }) {
  const [c, setC] = useState(inicial);
  const [tarifa, setTarifa] = useState(inicial.tarifa_servicio);
  const [centro, setCentro] = useState<Punto>({
    lat: Number(inicial.zona_centro_lat),
    lng: Number(inicial.zona_centro_lng),
  });
  const [radio, setRadio] = useState(inicial.zona_radio_m);
  const [error, setError] = useState<ApiError | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    setGuardado(false);
    try {
      const nueva = await api<Configuracion>("configuracion/", {
        metodo: "PATCH",
        datos: {
          tarifa_servicio: tarifa,
          zona_centro_lat: centro.lat.toFixed(6),
          zona_centro_lng: centro.lng.toFixed(6),
          zona_radio_m: radio,
        },
      });
      setC(nueva);
      setGuardado(true);
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Algo salió mal."));
    } finally {
      setEnviando(false);
    }
  }

  const sinTarifa = Number(c.tarifa_servicio) <= 0;

  return (
    <form onSubmit={guardar} className="flex flex-col gap-4">
      <Titulo>Tarifa y zona</Titulo>
      {sinTarifa && (
        <Aviso tipo="espera">Mientras la tarifa sea $0 los clientes no pueden registrar envíos.</Aviso>
      )}
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr] lg:items-start">
      <section className="hoja flex flex-col gap-4 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">Tarifa por servicio</h2>
        <Campo
          etiqueta="Monto en pesos (MXN)"
          type="number"
          inputMode="decimal"
          min={0}
          step="0.50"
          value={tarifa}
          onChange={(e) => setTarifa(e.target.value)}
          error={error?.campo("tarifa_servicio")}
          ayuda="Se aplica a los pedidos nuevos; los ya registrados conservan su tarifa."
          className="[&_input]:font-mono [&_input]:text-2xl [&_input]:font-bold"
        />
      </section>
      <section className="hoja flex flex-col gap-4 p-5 sm:p-6">
        <h2 className="text-lg font-extrabold">Zona de servicio</h2>
        <p className="text-gris">
          Toca el mapa o arrastra el pin para mover el centro. Los puntos de recolección y entrega deben quedar dentro del
          círculo.
        </p>
        <MapaZona centro={centro} radio={radio} onCentro={setCentro} />
        <div className="flex flex-col gap-2">
          <label htmlFor="radio-zona" className="flex items-baseline justify-between">
            Radio
            <span className="num text-xl font-bold text-iris">
              {(radio / 1000).toLocaleString("es-MX", { maximumFractionDigits: 2 })} km
            </span>
          </label>
          <input
            id="radio-zona"
            type="range"
            min={200}
            max={10000}
            step={100}
            value={radio}
            onChange={(e) => setRadio(Number(e.target.value))}
            className="h-2 w-full cursor-pointer"
          />
          {error?.campo("zona_radio_m") && (
            <p className="text-sm font-semibold text-alto">{error.campo("zona_radio_m")}</p>
          )}
        </div>
        <p className="num text-sm text-gris">
          Centro: {centro.lat.toFixed(6)}, {centro.lng.toFixed(6)}
        </p>
      </section>
      </div>
      {error && !Object.keys(error.campos).length && <Aviso tipo="error">{error.message}</Aviso>}
      {guardado && <Aviso tipo="exito">Cambios guardados. Quedaron en la bitácora.</Aviso>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gris">Última actualización: {formatoFechaHora(c.actualizado_en)}</p>
        <Boton type="submit" tamano="grande" cargando={enviando}>
          Guardar cambios
        </Boton>
      </div>
    </form>
  );
}
