// Memoria de las respuestas de la API mientras la app está abierta: una pantalla que ya se vio
// aparece al instante con lo último que se supo y se actualiza sola en segundo plano, como en
// las apps nativas (sin pantalla en blanco mientras responde el servidor).

import type { EstadoPedido, Pedido } from "./tipos";

const memoria = new Map<string, unknown>();

export function leerCache<T>(ruta: string): T | undefined {
  return memoria.get(ruta) as T | undefined;
}

export function guardarCache(ruta: string, datos: unknown) {
  memoria.set(ruta, datos);
}

/** Al cerrar sesión o entrar con otra cuenta no debe quedar nada de la anterior. */
export function borrarCache() {
  memoria.clear();
}

// Los pedidos solo avanzan: entre dos copias se queda la más avanzada.
const RANGO: Record<EstadoPedido, number> = {
  pendiente: 0,
  aceptado: 1,
  en_recoleccion: 2,
  en_camino: 3,
  entregado: 4,
  cancelado: 4,
};

/**
 * Deja listo el detalle de un pedido que ya se tiene (de una lista o de una acción), para que
 * su pantalla abra al instante. No reemplaza una copia más avanzada.
 */
export function sembrarPedido(p: Pedido) {
  const ruta = `pedidos/${p.id}/`;
  const antes = leerCache<Pedido>(ruta);
  if (!antes || RANGO[p.estado] > RANGO[antes.estado]) guardarCache(ruta, p);
}
