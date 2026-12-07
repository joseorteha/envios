/**
 * Proxy de /api/* hacia el backend de Django.
 *
 * El navegador solo habla con el frontend (mismo origen): no hace falta CORS y la
 * dirección interna del backend (BACKEND_URL) se lee al arrancar el servidor, así la
 * misma imagen sirve en Docker y en desarrollo local.
 */

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

// Encabezados que no deben reenviarse tal cual entre servidores.
const SALTO = new Set([
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "content-length",
  "accept-encoding",
  "content-encoding",
]);

async function reenviar(request: Request): Promise<Response> {
  const entrada = new URL(request.url);
  const destino = `${BACKEND_URL}${entrada.pathname}${entrada.search}`;

  const encabezados = new Headers();
  request.headers.forEach((valor, clave) => {
    if (!SALTO.has(clave.toLowerCase())) encabezados.set(clave, valor);
  });

  const conCuerpo = !["GET", "HEAD"].includes(request.method);
  let respuesta: Response;
  try {
    respuesta = await fetch(destino, {
      method: request.method,
      headers: encabezados,
      body: conCuerpo ? await request.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return Response.json(
      { detail: "No hay conexión con el servidor. Intenta de nuevo en un momento." },
      { status: 502 },
    );
  }

  const salida = new Headers();
  respuesta.headers.forEach((valor, clave) => {
    if (!SALTO.has(clave.toLowerCase())) salida.set(clave, valor);
  });
  return new Response(respuesta.body, { status: respuesta.status, headers: salida });
}

export const GET = reenviar;
export const POST = reenviar;
export const PATCH = reenviar;
export const PUT = reenviar;
export const DELETE = reenviar;
