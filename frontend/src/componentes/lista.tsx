"use client";

import { useEffect, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { guardarCache, leerCache } from "@/lib/cache";
import { useIntervalo } from "@/lib/ganchos";
import type { Pagina } from "@/lib/tipos";

import { Aviso, Boton, Cargando } from "./ui";

/** La API devuelve `next` como URL absoluta del backend; aquí se pide por el proxy /api. */
function rutaRelativa(url: string): string {
  const u = new URL(url);
  return `${u.pathname.replace(/^\/api\//, "")}${u.search}`;
}

/** Lista paginada de la API con "Ver más" y recarga periódica opcional de la primera página. */
export function useListaPaginada<T>(ruta: string | null, sondeoMs: number | null = null) {
  const [rutaCargada, setRutaCargada] = useState<string | null>(null);
  const [todos, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [siguiente, setSiguiente] = useState<string | null>(null);
  const [masCargando, setMasCargando] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  function aplicar(r: string, p: Pagina<T> | ApiError) {
    if (p instanceof ApiError) setError(p);
    else {
      guardarCache(r, p);
      setItems(p.results);
      setTotal(p.count);
      setSiguiente(p.next);
      setError(null);
    }
    setRutaCargada(r);
  }

  const pedir = (r: string) =>
    api<Pagina<T>>(r).catch((e) => (e instanceof ApiError ? e : new ApiError(0, "Algo salió mal.")));

  async function primera() {
    if (ruta) aplicar(ruta, await pedir(ruta));
  }

  useEffect(() => {
    if (!ruta) return;
    let vigente = true;
    pedir(ruta).then((p) => vigente && aplicar(ruta, p));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruta]);

  // Mientras llega la respuesta de una ruta nueva no se muestran los datos de la anterior, pero
  // sí lo último que se supo de esta ruta si ya se había visto (aparece al instante).
  const nueva = rutaCargada !== ruta;
  const guardada = nueva && ruta ? leerCache<Pagina<T>>(ruta) : undefined;
  const cargando = nueva && !guardada;
  const items = nueva ? (guardada?.results ?? []) : todos;

  // La recarga periódica solo si no se pidieron más páginas (no perder lo cargado).
  useIntervalo(() => {
    if (items.length <= 20) primera();
  }, sondeoMs);

  async function mas() {
    if (!siguiente) return;
    setMasCargando(true);
    try {
      const p = await api<Pagina<T>>(rutaRelativa(siguiente));
      setItems((prev) => [...prev, ...p.results]);
      setSiguiente(p.next);
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, "Algo salió mal."));
    } finally {
      setMasCargando(false);
    }
  }

  return {
    items,
    setItems,
    total: nueva ? (guardada?.count ?? 0) : total,
    siguiente: nueva ? (guardada?.next ?? null) : siguiente,
    cargando,
    masCargando,
    error,
    mas,
    recargar: primera,
  };
}

export function PieLista({
  lista,
}: {
  lista: { siguiente: string | null; masCargando: boolean; mas: () => void; error: ApiError | null };
}) {
  return (
    <>
      {lista.error && <Aviso tipo="error" className="mt-4">{lista.error.message}</Aviso>}
      {lista.siguiente && (
        <div className="mt-6 flex justify-center">
          <Boton variante="secundario" tamano="grande" className="w-full sm:w-auto" cargando={lista.masCargando} onClick={lista.mas}>
            Ver más
          </Boton>
        </div>
      )}
    </>
  );
}

export { Cargando };
