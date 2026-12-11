// Avisos entre partes de la app que no se conocen entre sí: la campana, la lista de avisos y
// la pantalla del pedido abierta.

import { useEffect, useRef } from "react";

/** Cambió cuántos avisos hay sin leer: la campana vuelve a contar. */
export const EVENTO_AVISOS = "tyv:avisos";
/** Llegó un aviso de un pedido (detail = id): si está abierto, se recarga en ese momento. */
export const EVENTO_PEDIDO = "tyv:pedido";

export function avisarCambioAvisos() {
  window.dispatchEvent(new Event(EVENTO_AVISOS));
}

export function avisarCambioPedido(id: number) {
  window.dispatchEvent(new CustomEvent<number>(EVENTO_PEDIDO, { detail: id }));
}

/** Escucha un evento de la ventana mientras el componente está montado. */
export function useEvento<T = undefined>(nombre: string, fn: (detalle: T) => void) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    const oyente = (e: Event) => ref.current((e as CustomEvent<T>).detail);
    window.addEventListener(nombre, oyente);
    return () => window.removeEventListener(nombre, oyente);
  }, [nombre]);
}
