"use client";

import Link from "next/link";
import { useState } from "react";

import { Aviso, Hueso, Pestanas, Titulo } from "@/componentes/ui";
import { formatoDinero } from "@/lib/formato";
import { useConsulta } from "@/lib/ganchos";
import type { CobradoRepartidor } from "@/lib/tipos";

type Dia = CobradoRepartidor["dias"][number];

const DIA_SEMANA = new Intl.DateTimeFormat("es-MX", { weekday: "short" });
const DIA_LARGO = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" });

/** "2026-12-10" como fecha local (sin que la zona horaria la mueva un día). */
function fechaLocal(iso: string) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}

function nombreCorto(iso: string, esHoy: boolean) {
  if (esHoy) return "Hoy";
  return DIA_SEMANA.format(fechaLocal(iso)).replace(".", "");
}

function nombreLargo(iso: string, esHoy: boolean) {
  const texto = DIA_LARGO.format(fechaLocal(iso));
  return esHoy ? `Hoy, ${texto}` : texto.charAt(0).toUpperCase() + texto.slice(1);
}

function entregasTexto(n: number) {
  return n === 1 ? "1 entrega" : `${n} entregas`;
}

/**
 * Columnas del efectivo por día (una sola serie: sin leyenda). Tocar una columna muestra ese día
 * arriba; el día elegido empieza en hoy. La lista de abajo es la vista en tabla.
 */
function Columnas({ dias, elegido, onElegir }: { dias: Dia[]; elegido: number; onElegir: (i: number) => void }) {
  const maximo = Math.max(...dias.map((d) => Number(d.cobrado)), 0);
  const muchos = dias.length > 10;
  const ultimo = dias.length - 1;
  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-44 border-b border-borde" role="group" aria-label="Efectivo cobrado por día">
        <div className="flex h-full items-end gap-0.5">
          {dias.map((d, i) => {
            const valor = Number(d.cobrado);
            const alto = maximo > 0 ? Math.max((valor / maximo) * 100, valor > 0 ? 3 : 0) : 0;
            const activo = i === elegido;
            return (
              <button
                key={d.fecha}
                type="button"
                onClick={() => onElegir(i)}
                aria-pressed={activo}
                aria-label={`${nombreLargo(d.fecha, i === ultimo)}: ${formatoDinero(d.cobrado)}, ${entregasTexto(d.entregas)}`}
                className="group flex h-full min-w-0 flex-1 items-end justify-center rounded-t-md outline-offset-2"
              >
                <span
                  className={`block w-full max-w-6 rounded-t-[4px] transition-[height,background-color] duration-300 ${
                    activo ? "bg-iris" : valor > 0 ? "bg-iris/45 group-hover:bg-iris/70" : ""
                  }`}
                  style={{ height: `${alto}%` }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex gap-0.5 text-xs text-gris" aria-hidden>
        {dias.map((d, i) => (
          <span key={d.fecha} className={`min-w-0 flex-1 text-center ${i === elegido ? "font-bold text-tinta" : ""}`}>
            {/* Con 30 días solo se nombra uno de cada cinco (y hoy). */}
            {!muchos || i === ultimo || (ultimo - i) % 5 === 0
              ? muchos
                ? i === ultimo
                  ? "Hoy"
                  : String(fechaLocal(d.fecha).getDate())
                : nombreCorto(d.fecha, i === ultimo)
              : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function Esqueleto() {
  return (
    <div role="status" className="flex flex-col gap-5">
      <span className="sr-only">Cargando…</span>
      <Hueso className="h-12 w-48" />
      <Hueso className="h-44 w-full rounded-2xl" />
      <Hueso className="h-14 w-full rounded-2xl" />
      <Hueso className="h-14 w-full rounded-2xl" />
    </div>
  );
}

export default function Cobrado() {
  const [periodo, setPeriodo] = useState<"7" | "30">("7");
  const consulta = useConsulta<CobradoRepartidor>(`pedidos/cobrado/?dias=${periodo}`, 60_000);
  const [elegido, setElegido] = useState<number | null>(null);
  const datos = consulta.datos;
  const dias = datos?.dias ?? [];
  const ultimo = dias.length - 1;
  const i = elegido !== null && elegido <= ultimo ? elegido : ultimo;
  const dia = dias[i];

  return (
    <>
      <Titulo texto="El efectivo que recibiste de los clientes, según el día de la entrega.">Lo cobrado</Titulo>
      <Pestanas
        etiqueta="Periodo"
        valor={periodo}
        onCambio={(v) => {
          setPeriodo(v);
          setElegido(null);
        }}
        opciones={[
          { valor: "7", texto: "7 días" },
          { valor: "30", texto: "30 días" },
        ]}
      />
      {consulta.cargando ? (
        <Esqueleto />
      ) : !datos ? (
        <Aviso tipo="error">{consulta.error?.message ?? "No se pudo cargar lo cobrado."}</Aviso>
      ) : (
        <div className="flex flex-col gap-5">
          <section className="hoja flex flex-col gap-5 p-5">
            <div>
              <p className="text-sm text-gris">Últimos {periodo} días</p>
              <p className="num text-4xl font-bold tracking-tight">{formatoDinero(datos.cobrado)}</p>
              <p className="text-sm text-gris">{entregasTexto(datos.entregas)}</p>
            </div>
            {dia && (
              <p className="flex items-baseline justify-between gap-3 rounded-2xl bg-crema px-4 py-3" aria-live="polite">
                <span className="min-w-0 truncate text-sm font-bold">{nombreLargo(dia.fecha, i === ultimo)}</span>
                <span className="shrink-0 text-sm text-gris">
                  <span className="num font-extrabold text-tinta">{formatoDinero(dia.cobrado)}</span> ·{" "}
                  {entregasTexto(dia.entregas)}
                </span>
              </p>
            )}
            <Columnas dias={dias} elegido={i} onElegir={setElegido} />
          </section>

          {Number(datos.por_cobrar) > 0 && (
            <Aviso tipo="espera">
              Tienes <strong className="num">{formatoDinero(datos.por_cobrar)}</strong> de entregas con el pago sin
              confirmar; no se suman aquí hasta que lo confirmes.{" "}
              <Link href="/repartidor/entregas" className="font-bold underline underline-offset-2">
                Ver mis entregas
              </Link>
            </Aviso>
          )}

          <section aria-label="Día por día">
            <h2 className="mb-2 text-lg font-extrabold">Día por día</h2>
            {datos.entregas === 0 ? (
              <p className="text-gris">Sin entregas en estos días.</p>
            ) : (
              <ul className="hoja divide-y divide-borde">
                {dias
                  .map((d, j) => ({ d, j }))
                  .filter(({ d }) => d.entregas > 0)
                  .reverse()
                  .map(({ d, j }) => (
                    <li key={d.fecha} className="flex items-center justify-between gap-3 px-4 py-3.5">
                      <span className="min-w-0">
                        <span className="block truncate font-bold">{nombreLargo(d.fecha, j === ultimo)}</span>
                        <span className="block text-sm text-gris">{entregasTexto(d.entregas)}</span>
                      </span>
                      <span className="num shrink-0 font-extrabold">{formatoDinero(d.cobrado)}</span>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
