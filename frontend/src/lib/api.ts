// Cliente de la API. Guarda los tokens JWT en localStorage y renueva el de acceso
// con el de refresco cuando vence (una sola renovación a la vez).

import { borrarCache } from "./cache";

const CLAVE = "tyv.sesion";

interface Tokens {
  access: string;
  refresh: string;
}

export class ApiError extends Error {
  status: number;
  campos: Record<string, string[]>;

  constructor(status: number, mensaje: string, campos: Record<string, string[]> = {}) {
    super(mensaje);
    this.status = status;
    this.campos = campos;
  }

  /** Primer error de un campo, para mostrarlo debajo del control. */
  campo(nombre: string): string | undefined {
    return this.campos[nombre]?.[0];
  }
}

export function leerTokens(): Tokens | null {
  if (typeof window === "undefined") return null;
  try {
    const crudo = localStorage.getItem(CLAVE);
    return crudo ? (JSON.parse(crudo) as Tokens) : null;
  } catch {
    return null;
  }
}

export function guardarTokens(tokens: Tokens | null) {
  if (tokens) localStorage.setItem(CLAVE, JSON.stringify(tokens));
  else {
    localStorage.removeItem(CLAVE);
    borrarCache();
  }
}

let renovando: Promise<boolean> | null = null;

export async function renovar(): Promise<boolean> {
  const tokens = leerTokens();
  if (!tokens?.refresh) return false;
  renovando ??= fetch("/api/auth/token/refrescar/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh: tokens.refresh }),
  })
    .then(async (r) => {
      if (!r.ok) {
        guardarTokens(null);
        return false;
      }
      const datos = (await r.json()) as Partial<Tokens>;
      guardarTokens({ access: datos.access!, refresh: datos.refresh ?? tokens.refresh });
      return true;
    })
    .catch(() => false)
    .finally(() => {
      renovando = null;
    });
  return renovando;
}

const MENSAJES: Record<number, string> = {
  401: "Tu sesión terminó. Vuelve a iniciar sesión.",
  403: "No tienes permiso para hacer esto.",
  404: "No encontramos lo que buscas.",
  429: "Demasiados intentos. Espera un minuto y vuelve a intentarlo.",
  502: "No hay conexión con el servidor. Intenta de nuevo en un momento.",
};

export async function aError(r: Response): Promise<ApiError> {
  let cuerpo: unknown = null;
  try {
    cuerpo = await r.json();
  } catch {
    /* sin cuerpo JSON */
  }
  const campos: Record<string, string[]> = {};
  let mensaje = MENSAJES[r.status] ?? "Algo salió mal. Intenta de nuevo.";
  if (cuerpo && typeof cuerpo === "object") {
    for (const [clave, valor] of Object.entries(cuerpo as Record<string, unknown>)) {
      const lista = Array.isArray(valor) ? valor.map(String) : [String(valor)];
      if (clave === "detail" || clave === "non_field_errors") mensaje = lista[0];
      else campos[clave] = lista;
    }
    if (r.status === 400 && !("detail" in (cuerpo as object)) && Object.keys(campos).length) {
      mensaje = "Revisa los datos marcados.";
    }
  }
  return new ApiError(r.status, mensaje, campos);
}

interface Opciones {
  metodo?: "GET" | "POST" | "PATCH" | "DELETE";
  datos?: unknown;
  /** Sin token (registro, inicio de sesión, recuperación). */
  publica?: boolean;
  signal?: AbortSignal;
}

export async function api<T>(ruta: string, { metodo = "GET", datos, publica, signal }: Opciones = {}): Promise<T> {
  const hacer = () => {
    const headers: Record<string, string> = { Accept: "application/json" };
    // FormData (archivos): el navegador pone el Content-Type con su separador.
    const archivo = datos instanceof FormData;
    if (datos !== undefined && !archivo) headers["Content-Type"] = "application/json";
    const tokens = leerTokens();
    if (!publica && tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
    return fetch(`/api/${ruta.replace(/^\//, "")}`, {
      method: metodo,
      headers,
      body: archivo ? datos : datos !== undefined ? JSON.stringify(datos) : undefined,
      signal,
      cache: "no-store",
    });
  };

  let r = await hacer();
  if (r.status === 401 && !publica && (await renovar())) r = await hacer();
  if (!r.ok) throw await aError(r);
  if (r.status === 204) return undefined as T;
  return (await r.json()) as T;
}
