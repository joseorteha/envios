// Puente con la app móvil (Capacitor). La app carga esta misma página web; aquí se usan
// las funciones que solo existen dentro de ella. En el navegador nada de esto se activa.

import { Capacitor, CapacitorHttp, registerPlugin } from "@capacitor/core";
import { useSyncExternalStore } from "react";

import { aError, leerTokens, renovar } from "./api";

/** true dentro de la app de Android o iPhone. Llamar en efectos, no al renderizar en el servidor. */
export function esApp(): boolean {
  return Capacitor.isNativePlatform();
}

const sinSuscripcion = () => () => undefined;

/** Versión en gancho de esApp(): false en el servidor y en el primer render, sin desajustes de hidratación. */
export function useEsApp(): boolean {
  return useSyncExternalStore(sinSuscripcion, esApp, () => false);
}

/** Lectura del GPS que entrega el plugin @capacitor-community/background-geolocation. */
export interface LecturaGps {
  latitude: number;
  longitude: number;
  accuracy: number;
  time: number | null;
}

interface PluginUbicacion {
  addWatcher(
    opciones: {
      backgroundMessage?: string;
      backgroundTitle?: string;
      requestPermissions?: boolean;
      stale?: boolean;
      distanceFilter?: number;
    },
    alRecibir: (lectura?: LecturaGps, error?: Error & { code?: string }) => void,
  ): Promise<string>;
  removeWatcher(opciones: { id: string }): Promise<void>;
  openSettings(): Promise<void>;
}

/**
 * Ubicación que sigue llegando con el teléfono bloqueado o con otra app encima.
 * En Android se muestra un aviso fijo mientras está activa (lo exige el sistema).
 */
export const UbicacionFondo = registerPlugin<PluginUbicacion>("BackgroundGeolocation");

/**
 * POST a la API por la conexión nativa del teléfono. Con la app en segundo plano,
 * Android frena las peticiones que salen del navegador interno; estas no.
 */
export async function enviarNativo<T>(ruta: string, datos: unknown): Promise<T> {
  const hacer = () => {
    const tokens = leerTokens();
    return CapacitorHttp.post({
      url: `${window.location.origin}/api/${ruta.replace(/^\//, "")}`,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(tokens?.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
      },
      data: datos,
    });
  };
  let r = await hacer();
  if (r.status === 401 && (await renovar())) r = await hacer();
  if (r.status < 200 || r.status >= 300) {
    const cuerpo = typeof r.data === "string" ? r.data : JSON.stringify(r.data ?? {});
    throw await aError(new Response(cuerpo, { status: r.status }));
  }
  return r.data as T;
}

/* ---------- Vibración (@capacitor/haptics) ---------- */

interface PluginVibracion {
  impact(opciones: { style: "LIGHT" | "MEDIUM" | "HEAVY" }): Promise<void>;
  notification(opciones: { type: "SUCCESS" | "WARNING" | "ERROR" }): Promise<void>;
}

const Vibracion = registerPlugin<PluginVibracion>("Haptics");

/**
 * Vibración corta del sistema, como en las apps nativas. Solo dentro de la app: en el navegador
 * no hace nada (y en versiones viejas de la app sin el plugin, tampoco).
 */
export function vibrar(tipo: "toque" | "ligero" | "exito" | "error" = "toque") {
  if (!esApp()) return;
  const p =
    tipo === "exito"
      ? Vibracion.notification({ type: "SUCCESS" })
      : tipo === "error"
        ? Vibracion.notification({ type: "ERROR" })
        : Vibracion.impact({ style: tipo === "ligero" ? "LIGHT" : "MEDIUM" });
  p.catch(() => undefined);
}

/* ---------- Entrar con Google en la app (@capgo/capacitor-social-login) ---------- */

interface PluginAccesoSocial {
  initialize(opciones: {
    google: {
      webClientId: string;
      iOSClientId?: string;
      iOSServerClientId?: string;
      mode: "online";
      skipAuthOnlyAuthorizationAfterSignIn?: boolean;
    };
  }): Promise<void>;
  login(opciones: { provider: "google"; options: Record<string, never> }): Promise<{ result?: { idToken?: string | null } }>;
}

const AccesoSocial = registerPlugin<PluginAccesoSocial>("SocialLogin");

/**
 * true si esta app puede entrar con Google de forma nativa: tiene el plugin (las versiones
 * viejas de la app no) y el servidor indica que la plataforma ya está dada de alta en Google.
 */
export function googleNativoDisponible(iosClientId: string, androidListo: boolean): boolean {
  if (!esApp() || !Capacitor.isPluginAvailable("SocialLogin")) return false;
  return Capacitor.getPlatform() === "ios" ? !!iosClientId : androidListo;
}

/** Abre la ventana de cuentas de Google del sistema y devuelve el token de identidad. */
export async function entrarConGoogleNativo(webClientId: string, iosClientId: string): Promise<string> {
  await AccesoSocial.initialize({
    google: {
      webClientId,
      iOSClientId: iosClientId || undefined,
      iOSServerClientId: webClientId,
      mode: "online",
      // Solo hace falta el token de identidad, no permisos extra de Google.
      skipAuthOnlyAuthorizationAfterSignIn: true,
    },
  });
  const r = await AccesoSocial.login({ provider: "google", options: {} });
  const token = r.result?.idToken;
  if (!token) throw new Error("Google no devolvió el token.");
  return token;
}
