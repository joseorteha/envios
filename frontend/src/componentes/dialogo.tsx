"use client";

import { useEffect, useRef, useState } from "react";

import { ApiError } from "@/lib/api";

import { Aviso, Boton, Campo } from "./ui";

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  texto?: React.ReactNode;
  /**
   * Si se da, el diálogo pide un texto obligatorio: un motivo (varias líneas) o, con `corto`,
   * un dato de una línea como el nombre de un lugar.
   */
  pedirMotivo?: string | { etiqueta: string; corto?: boolean; maxLength?: number; placeholder?: string; falta?: string };
  confirmar: string;
  peligro?: boolean;
  onConfirmar: (motivo: string) => Promise<void>;
  children?: React.ReactNode;
}

/** Diálogo modal nativo (<dialog>): atrapa el foco y se cierra con Esc. */
export function Dialogo({
  abierto,
  onCerrar,
  titulo,
  texto,
  pedirMotivo,
  confirmar,
  peligro,
  onConfirmar,
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const pedir = typeof pedirMotivo === "string" ? { etiqueta: pedirMotivo } : pedirMotivo;
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) {
      setMotivo("");
      setError(null);
      d.showModal();
    }
    if (!abierto && d.open) d.close();
  }, [abierto]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (pedir && !motivo.trim()) {
      setError(pedir.falta ?? "Escribe el motivo.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await onConfirmar(motivo.trim());
      onCerrar();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? (err.campo("motivo") ?? Object.values(err.campos)[0]?.[0] ?? err.message)
          : "Algo salió mal.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      className="dialogo"
    >
      <form onSubmit={enviar} className="flex flex-col gap-4 px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pt-6">
        <span aria-hidden className="mx-auto mb-2 h-1 w-10 rounded-full bg-crema-2 sm:hidden" />
        <h2 className="text-2xl font-extrabold">{titulo}</h2>
        {texto && <div className="text-gris">{texto}</div>}
        {children}
        {pedir && (
          <Campo
            etiqueta={pedir.etiqueta}
            multilinea={!pedir.corto}
            placeholder={pedir.placeholder}
            value={motivo}
            maxLength={pedir.maxLength ?? 500}
            onChange={(e) => setMotivo(e.target.value)}
            autoFocus
          />
        )}
        {error && <Aviso tipo="error">{error}</Aviso>}
        <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Boton variante="secundario" tamano="grande" onClick={onCerrar}>
            Volver
          </Boton>
          <Boton type="submit" tamano="grande" variante={peligro ? "peligro" : "primario"} cargando={enviando}>
            {confirmar}
          </Boton>
        </div>
      </form>
    </dialog>
  );
}
