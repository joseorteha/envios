// Puente con la app móvil (Capacitor). La app carga esta misma página web; aquí se usan
// las funciones que solo existen dentro de ella. En el navegador nada de esto se activa.

import { Capacitor, CapacitorHttp, registerPlugin, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { useEffect, useSyncExternalStore } from "react";

import { aError, api, leerTokens, renovar } from "./api";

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
 * Petición a la API por la conexión nativa del teléfono. Con la app en segundo plano,
 * Android frena las peticiones que salen del navegador interno; estas no.
 */
async function pedirNativo<T>(metodo: "GET" | "POST", ruta: string, datos?: unknown): Promise<T> {
  const hacer = () => {
    const tokens = leerTokens();
    return CapacitorHttp.request({
      method: metodo,
      url: `${window.location.origin}/api/${ruta.replace(/^\//, "")}`,
      headers: {
        Accept: "application/json",
        ...(metodo === "POST" ? { "Content-Type": "application/json" } : {}),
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

/** POST a la API por la conexión nativa (ver pedirNativo). */
export function enviarNativo<T>(ruta: string, datos: unknown): Promise<T> {
  return pedirNativo<T>("POST", ruta, datos);
}

/** GET a la API por la conexión nativa (ver pedirNativo). */
export function leerNativo<T>(ruta: string): Promise<T> {
  return pedirNativo<T>("GET", ruta);
}

/* ---------- Avisos en la barra del teléfono (@capacitor/local-notifications) ---------- */

export type PermisoAvisos = "prompt" | "prompt-with-rationale" | "granted" | "denied";

interface PluginAvisosLocales {
  checkPermissions(): Promise<{ display: PermisoAvisos }>;
  requestPermissions(): Promise<{ display: PermisoAvisos }>;
  createChannel(canal: {
    id: string;
    name: string;
    description?: string;
    importance?: 1 | 2 | 3 | 4 | 5;
    visibility?: -1 | 0 | 1;
    vibration?: boolean;
  }): Promise<void>;
  schedule(opciones: {
    notifications: { id: number; title: string; body: string; channelId?: string; autoCancel?: boolean; extra?: DestinoAviso }[];
  }): Promise<unknown>;
  removeAllDeliveredNotifications(): Promise<void>;
  addListener(
    evento: "localNotificationActionPerformed",
    fn: (accion: { notification: { extra?: DestinoAviso } }) => void,
  ): Promise<{ remove: () => Promise<void> }>;
}

/** A dónde lleva tocar el aviso y qué notificación de la app marca como leída. */
export interface DestinoAviso {
  href: string;
  id: number;
}

const AvisosLocales = registerPlugin<PluginAvisosLocales>("LocalNotifications");

/** true si esta versión de la app muestra avisos del sistema (las versiones viejas no traen el plugin). */
export function hayAvisosSistema(): boolean {
  return esApp() && Capacitor.isPluginAvailable("LocalNotifications");
}

export async function permisoAvisos(): Promise<PermisoAvisos | null> {
  if (!hayAvisosSistema()) return null;
  return AvisosLocales.checkPermissions()
    .then((r) => r.display)
    .catch(() => null);
}

/** Muestra la pregunta del sistema ("¿Permitir notificaciones?"). */
export async function pedirPermisoAvisos(): Promise<PermisoAvisos | null> {
  if (!hayAvisosSistema()) return null;
  return AvisosLocales.requestPermissions()
    .then((r) => r.display)
    .catch(() => null);
}

let canal: Promise<void> | null = null;

/** Canal de Android con prioridad alta: el aviso baja como cartel, suena y vibra. */
function prepararCanal(): Promise<void> {
  if (Capacitor.getPlatform() !== "android") return Promise.resolve();
  canal ??= AvisosLocales.createChannel({
    id: "pedidos",
    name: "Pedidos",
    description: "Cuando aceptan, recogen o entregan un pedido y cuando llega una solicitud nueva.",
    importance: 4,
    visibility: 1,
    vibration: true,
  }).catch(() => undefined);
  return canal;
}

/** Pone un aviso en la barra del teléfono (para cuando la app está en segundo plano). */
export async function avisoSistema(aviso: { titulo: string; texto: string; destino: DestinoAviso }) {
  if (!hayAvisosSistema()) return;
  await prepararCanal();
  await AvisosLocales.schedule({
    notifications: [
      {
        // El id de la notificación de la app: si llega dos veces, no se duplica en la barra.
        id: aviso.destino.id,
        title: aviso.titulo,
        body: aviso.texto,
        channelId: "pedidos",
        autoCancel: true,
        extra: aviso.destino,
      },
    ],
  }).catch(() => undefined);
}

/** Al volver a la app, los avisos de la barra ya se ven dentro: se quitan de la barra. */
export function limpiarAvisosSistema() {
  if (hayAvisosSistema()) AvisosLocales.removeAllDeliveredNotifications().catch(() => undefined);
}

/** Tocar un aviso de la barra abre la pantalla que corresponde. */
export function useAbrirDesdeAviso(abrir: (destino: DestinoAviso) => void) {
  useEffect(() => {
    if (!hayAvisosSistema()) return;
    const oyente = AvisosLocales.addListener("localNotificationActionPerformed", ({ notification }) => {
      if (notification.extra?.href) abrir(notification.extra);
    });
    return () => {
      oyente.then((o) => o.remove()).catch(() => undefined);
    };
  }, [abrir]);
}

/* ---------- Avisos push de Android (@capacitor/push-notifications + Firebase) ---------- */

type Oyente = Promise<{ remove: () => Promise<void> }>;

interface PluginPush {
  register(): Promise<void>;
  addListener(evento: "registration", fn: (token: { value: string }) => void): Oyente;
  addListener(evento: "registrationError", fn: (error: { error: string }) => void): Oyente;
  addListener(
    evento: "pushNotificationActionPerformed",
    fn: (accion: { notification: { data?: { tipo?: string; pedido_id?: string } } }) => void,
  ): Oyente;
}

const Push = registerPlugin<PluginPush>("PushNotifications");
const CLAVE_PUSH = "tyv-push";
let pushActivo = false;
let registrando: Promise<void> | null = null;

/**
 * true si esta compilación de la app trae Firebase: movil/scripts/firebase.mjs agrega
 * "TomaYVaPush" al user agent. Sin Firebase, registrar el teléfono cerraría la app.
 */
export function hayPush(): boolean {
  return (
    esApp() &&
    Capacitor.getPlatform() === "android" &&
    Capacitor.isPluginAvailable("PushNotifications") &&
    navigator.userAgent.includes("TomaYVaPush")
  );
}

/** true cuando el servidor ya manda los avisos por push a este teléfono. */
export function pushRegistrado(): boolean {
  return pushActivo;
}

/**
 * Registra el teléfono para que los avisos de esta cuenta lleguen aunque la app esté cerrada.
 * No pide permiso: eso lo hace "Activar avisos". Si algo falla, la app sigue con los avisos de siempre.
 */
export async function registrarPush(): Promise<void> {
  if (!hayPush() || pushActivo) return;
  // Una sola vez a la vez (la pantalla puede montarse de nuevo mientras tanto).
  if (registrando) return registrando;
  registrando = registrar().finally(() => {
    registrando = null;
  });
  return registrando;
}

async function registrar(): Promise<void> {
  await prepararCanal();
  const oyentes: Oyente[] = [];
  const token = await new Promise<string | null>((listo) => {
    oyentes.push(Push.addListener("registration", (t) => listo(t.value)));
    oyentes.push(Push.addListener("registrationError", () => listo(null)));
    Push.register().catch(() => listo(null));
    window.setTimeout(() => listo(null), 20_000);
  });
  for (const o of oyentes) o.then((x) => x.remove()).catch(() => undefined);
  if (!token) return;
  try {
    const r = await api<{ activo: boolean }>("auth/yo/dispositivos/", {
      metodo: "POST",
      datos: { token, plataforma: "android" },
    });
    localStorage.setItem(CLAVE_PUSH, token);
    // Si el servidor todavía no tiene Firebase, la app sigue avisando por su cuenta.
    pushActivo = r.activo;
  } catch {
    /* Sin conexión: se intenta de nuevo la próxima vez que abra la app. */
  }
}

/** Al cerrar sesión, este teléfono deja de recibir los avisos de la cuenta. */
export async function quitarPush(): Promise<void> {
  pushActivo = false;
  const token = typeof window === "undefined" ? null : localStorage.getItem(CLAVE_PUSH);
  if (!token) return;
  localStorage.removeItem(CLAVE_PUSH);
  await api("auth/yo/dispositivos/", { metodo: "DELETE", datos: { token } }).catch(() => undefined);
}

/** Tocar un aviso push (con la app cerrada o en segundo plano) abre la pantalla que corresponde. */
export function useAbrirDesdePush(abrir: (datos: { tipo: string; pedido_id: number | null }) => void) {
  useEffect(() => {
    if (!hayPush()) return;
    const oyente = Push.addListener("pushNotificationActionPerformed", ({ notification }) => {
      const d = notification.data ?? {};
      abrir({ tipo: d.tipo ?? "general", pedido_id: Number(d.pedido_id) || null });
    });
    return () => {
      oyente.then((o) => o.remove()).catch(() => undefined);
    };
  }, [abrir]);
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

/* ---------- Barras del sistema ---------- */

/**
 * true si la página se dibuja debajo de la barra de estado (iPhone y Android 15+). En Android más
 * viejo la barra tiene su propio fondo y no conviene cambiar el color de sus iconos.
 */
export function bajoLaBarra(): boolean {
  const sonda = document.createElement("div");
  sonda.style.cssText = "position:fixed;top:0;height:env(safe-area-inset-top);visibility:hidden";
  document.body.append(sonda);
  const debajo = sonda.offsetHeight > 0;
  sonda.remove();
  return debajo;
}

/**
 * Mientras la pantalla esté abierta, la hora y la batería se ven claras (para fondos oscuros)
 * y el fondo de la página es tinta, también al estirar la página en iPhone. Al salir, vuelve todo.
 */
export function useBarrasOscuras() {
  useEffect(() => {
    const raiz = document.documentElement;
    const antes = raiz.style.background;
    // La pantalla es tinta en los dos temas (tema-claro): el fondo detrás también.
    raiz.style.background = "#211735";
    raiz.dataset.barrasOscuras = "";
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const color = meta?.content;
    if (meta) meta.content = "#211735";
    const debajo = bajoLaBarra();
    if (esApp() && debajo) SystemBars.setStyle({ style: SystemBarsStyle.Dark }).catch(() => undefined);
    return () => {
      raiz.style.background = antes;
      delete raiz.dataset.barrasOscuras;
      if (meta && color) meta.content = color;
      // Al salir, los iconos vuelven a los del tema de la app.
      const oscuro = raiz.dataset.tema === "oscuro";
      if (esApp() && debajo) {
        SystemBars.setStyle({ style: oscuro ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
      }
    };
  }, []);
}

/* ---------- Botón "atrás" de Android (@capacitor/app) ---------- */

interface PluginApp {
  addListener(evento: "backButton", fn: (e: { canGoBack: boolean }) => void): Promise<{ remove: () => Promise<void> }>;
  exitApp(): Promise<void>;
}

const AppNativa = registerPlugin<PluginApp>("App");

/**
 * Atrás como en las apps de Android: cierra primero una hoja abierta; en una pantalla principal
 * (bienvenida o inicio del rol) sale de la app en lugar de volver al inicio de sesión.
 * Devuelve la función para quitar el oyente.
 */
export function manejarAtras(
  raices: Set<string>,
  padres: Record<string, string>,
  irA: (ruta: string) => void,
): () => void {
  if (Capacitor.getPlatform() !== "android" || !Capacitor.isPluginAvailable("App")) return () => undefined;
  const oyente = AppNativa.addListener("backButton", ({ canGoBack }) => {
    const hoja = document.querySelector<HTMLDialogElement>("dialog[open]");
    const padre = padres[location.pathname];
    if (hoja) hoja.close();
    // Entrar y registro llegan con replace (no dejan historial): "atrás" vuelve a la bienvenida.
    else if (!canGoBack && padre) irA(padre);
    else if (!canGoBack || raices.has(location.pathname)) AppNativa.exitApp().catch(() => undefined);
    else history.back();
  });
  return () => {
    oyente.then((o) => o.remove()).catch(() => undefined);
  };
}
